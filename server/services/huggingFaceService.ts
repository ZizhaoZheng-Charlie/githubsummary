import { InferenceClient } from "@huggingface/inference";

class HuggingFaceService {
  private getApiKey(): string | undefined {
    return process.env.HUGGINGFACE_API_KEY;
  }

  private getModel(): string {
    return "google/pegasus-large";
  }

  async generateSummary(text: string): Promise<string> {
    const apiKey = this.getApiKey();

    if (!apiKey) {
      throw new Error(
        "Hugging Face API key is missing. Please set HUGGINGFACE_API_KEY environment variable."
      );
    }

    try {
      const client = new InferenceClient(apiKey);
      const model = this.getModel();

      // Use the summarization method which automatically handles the X-HF-Task header
      const result = await client.summarization({
        model,
        inputs: text,
        provider: "auto",
      });

      // Extract summary text from response
      // The summarization method returns an object with summary_text property
      const resultAny = result as any;

      if (typeof resultAny === "string") {
        return resultAny.trim();
      }

      if (resultAny && typeof resultAny === "object") {
        // Handle array format if returned
        if (Array.isArray(resultAny) && resultAny.length > 0) {
          const firstResult = resultAny[0];
          if (
            firstResult &&
            typeof firstResult === "object" &&
            firstResult.summary_text &&
            typeof firstResult.summary_text === "string"
          ) {
            return firstResult.summary_text.trim();
          }
        }
        // Handle object format with summary_text property
        if (
          resultAny.summary_text &&
          typeof resultAny.summary_text === "string"
        ) {
          return resultAny.summary_text.trim();
        }
      }

      throw new Error("No content generated from Hugging Face API");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error("Error calling Hugging Face API:", errorMessage);

      // Log full error details for debugging
      if (error instanceof Error) {
        console.error("Error stack:", error.stack);
        if ((error as any).cause) {
          console.error("Error cause:", (error as any).cause);
        }
        // Check for HTTP error details
        if ((error as any).response) {
          console.error("HTTP Response:", (error as any).response);
        }
        if ((error as any).status) {
          console.error("HTTP Status:", (error as any).status);
        }
      }

      // Handle specific error cases
      if (errorMessage.includes("503") || errorMessage.includes("loading")) {
        throw new Error(
          "Model is loading. Please wait and try again in a few moments."
        );
      }

      if (
        errorMessage.includes("401") ||
        errorMessage.includes("Unauthorized")
      ) {
        throw new Error(
          "Hugging Face API authentication failed. Please check that your HUGGINGFACE_API_KEY is valid and has the correct permissions."
        );
      }

      if (errorMessage.includes("404") || errorMessage.includes("Not Found")) {
        throw new Error(
          `Hugging Face API model not found (404). The model "${this.getModel()}" may not be deployed for the Inference API. Please check the model's deployment status or consider using a different model.`
        );
      }

      if (errorMessage.includes("timeout") || errorMessage.includes("504")) {
        throw new Error(
          "Hugging Face API request timed out. The model may be slow to respond or unavailable. Please try again later."
        );
      }
      throw new Error(`Failed to generate summary: ${errorMessage}`);
    }
  }

  async summarizeWork(
    prMessages: Array<{ title: string; body: string; repo: string }>,
    commitMessages: Array<{ message: string; repo: string }>,
    startDate: string,
    endDate: string
  ): Promise<string> {
    // Build the text to summarize with all PR and commit messages
    // T5 summarization models work best with the actual content to summarize
    let textToSummarize = `Work completed between ${startDate} and ${endDate}:\n\n`;

    if (prMessages.length > 0) {
      textToSummarize += "Pull Requests:\n";
      prMessages.forEach((pr, index) => {
        textToSummarize += `${index + 1}. Repository: ${pr.repo}\n`;
        textToSummarize += `   Title: ${pr.title}\n`;
        if (pr.body && pr.body.trim()) {
          // Include full body, but truncate very long ones to avoid token limits
          const bodyText =
            pr.body.length > 500 ? pr.body.substring(0, 500) + "..." : pr.body;
          textToSummarize += `   Description: ${bodyText}\n`;
        }
        textToSummarize += "\n";
      });
    }

    if (commitMessages.length > 0) {
      textToSummarize += "Commits:\n";
      commitMessages.forEach((commit, index) => {
        textToSummarize += `${index + 1}. Repository: ${commit.repo}\n`;
        textToSummarize += `   Message: ${commit.message}\n\n`;
      });
    }

    // If there's no content, return a message
    if (prMessages.length === 0 && commitMessages.length === 0) {
      return "No pull requests or commits found for the specified date range.";
    }

    return this.generateSummary(textToSummarize);
  }
}

export const huggingFaceService = new HuggingFaceService();
