import { Request, Response } from "express";
import { githubService } from "../services/githubService.js";
import { huggingFaceService } from "../services/huggingFaceService.js";
import { FetchOptions } from "../models/github.js";

export const getUser = async (_req: Request, res: Response): Promise<void> => {
  try {
    const user = await githubService.getUser();
    console.log("GitHub user response:", user);
    res.json(user);
  } catch (error) {
    console.error("Error fetching authenticated user:", error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : "Failed to fetch user data",
    });
  }
};

export const getUserEvents = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const options: FetchOptions = {
      since: req.query.since as string | undefined,
      per_page: req.query.per_page as string | undefined,
    };
    const events = await githubService.getUserEvents(options);
    res.json(events);
  } catch (error) {
    console.error("Error fetching user events:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to fetch events",
    });
  }
};

export const getRepositoryCommits = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { owner, repo } = req.params;
    if (!owner || !repo) {
      res.status(400).json({
        error: "Owner and repo parameters are required",
      });
      return;
    }

    const options: FetchOptions = {
      since: req.query.since as string | undefined,
      per_page: req.query.per_page as string | undefined,
    };

    const commits = await githubService.getRepositoryCommits(
      owner,
      repo,
      options
    );
    res.json(commits);
  } catch (error) {
    console.error("Error fetching commits:", error);
    res.status(500).json({
      error: error instanceof Error ? error.message : "Failed to fetch commits",
    });
  }
};

export const getRepositoryPullRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { owner, repo } = req.params;
    if (!owner || !repo) {
      res.status(400).json({
        error: "Owner and repo parameters are required",
      });
      return;
    }

    const options: FetchOptions = {
      state: (req.query.state as string) || "all",
      per_page: req.query.per_page as string | undefined,
    };

    const pulls = await githubService.getRepositoryPullRequests(
      owner,
      repo,
      options
    );
    res.json(pulls);
  } catch (error) {
    console.error("Error fetching pull requests:", error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch pull requests",
    });
  }
};

export const getWeeklyActivity = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const repoNameFilter = req.query.repoNameFilter as string | undefined;
    const maxRepos = req.query.maxRepos
      ? parseInt(req.query.maxRepos as string, 10)
      : 100;
    const activityType =
      (req.query.activityType as "commits" | "pullrequests" | "all") || "all";
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;
    const activity = await githubService.getWeeklyActivity(
      repoNameFilter,
      maxRepos,
      activityType,
      startDate,
      endDate
    );
    console.log(
      `Weekly activity fetched successfully: ${activity.totalRepositories} repositories`
    );
    res.json(activity);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error fetching weekly activity:", errorMessage);
    console.error("Full error:", error);

    // Check if it's a rate limit error
    if (errorMessage.includes("rate limit")) {
      res.status(429).json({
        error: errorMessage,
        retryAfter: "Please wait before retrying",
      });
      return;
    }

    res.status(500).json({
      error: errorMessage || "Failed to fetch weekly activity",
    });
  }
};

export const getUserWeeklyReport = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { username } = req.params;
    if (!username) {
      res.status(400).json({
        error: "Username parameter is required",
      });
      return;
    }

    const repoNameFilter = req.query.repoNameFilter as string | undefined;
    const maxRepos = req.query.maxRepos
      ? parseInt(req.query.maxRepos as string, 10)
      : 100;
    const activityType =
      (req.query.activityType as "commits" | "pullrequests" | "all") || "all";
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const report = await githubService.getUserWeeklyReport(
      username,
      repoNameFilter,
      maxRepos,
      activityType,
      startDate,
      endDate
    );
    res.json(report);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error fetching user weekly report:", errorMessage);

    // Check if it's a rate limit error
    if (errorMessage.includes("rate limit")) {
      res.status(429).json({
        error: errorMessage,
        retryAfter: "Please wait before retrying",
      });
      return;
    }

    // Check if it's a 404 (user not found)
    if (errorMessage.includes("404") || errorMessage.includes("Not Found")) {
      res.status(404).json({
        error: "User not found",
      });
      return;
    }

    res.status(500).json({
      error: errorMessage || "Failed to fetch user weekly report",
    });
  }
};

export const getPullRequestMessages = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { username } = req.params;
    if (!username) {
      res.status(400).json({
        error: "Username parameter is required",
      });
      return;
    }

    const repoNameFilter = req.query.repoNameFilter as string | undefined;
    const maxRepos = req.query.maxRepos
      ? parseInt(req.query.maxRepos as string, 10)
      : 100;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const prMessages = await githubService.getAllPullRequestMessages(
      username,
      repoNameFilter,
      maxRepos,
      startDate,
      endDate
    );

    res.json({
      username,
      startDate: startDate || "default",
      endDate: endDate || "default",
      totalPRs: prMessages.length,
      pullRequests: prMessages,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error fetching pull request messages:", errorMessage);
    res.status(500).json({
      error: errorMessage || "Failed to fetch pull request messages",
    });
  }
};

export const getCommitMessages = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { username } = req.params;
    if (!username) {
      res.status(400).json({
        error: "Username parameter is required",
      });
      return;
    }

    const repoNameFilter = req.query.repoNameFilter as string | undefined;
    const maxRepos = req.query.maxRepos
      ? parseInt(req.query.maxRepos as string, 10)
      : 100;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const commitMessages = await githubService.getAllCommitMessages(
      username,
      repoNameFilter,
      maxRepos,
      startDate,
      endDate
    );

    res.json({
      username,
      startDate: startDate || "default",
      endDate: endDate || "default",
      totalCommits: commitMessages.length,
      commits: commitMessages,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error fetching commit messages:", errorMessage);
    res.status(500).json({
      error: errorMessage || "Failed to fetch commit messages",
    });
  }
};

export const summarizeWork = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { username } = req.params;
    if (!username) {
      res.status(400).json({
        error: "Username parameter is required",
      });
      return;
    }

    const repoNameFilter = req.query.repoNameFilter as string | undefined;
    const maxRepos = req.query.maxRepos
      ? parseInt(req.query.maxRepos as string, 10)
      : 100;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    if (!startDate || !endDate) {
      res.status(400).json({
        error: "startDate and endDate query parameters are required",
      });
      return;
    }

    console.log("Fetching PR and commit messages for summarization...", {
      username,
      startDate,
      endDate,
    });

    // Fetch both PR messages and commit messages
    const [prMessages, commitMessages] = await Promise.all([
      githubService.getAllPullRequestMessages(
        username,
        repoNameFilter,
        maxRepos,
        startDate,
        endDate
      ),
      githubService.getAllCommitMessages(
        username,
        repoNameFilter,
        maxRepos,
        startDate,
        endDate
      ),
    ]);

    console.log(
      `Fetched ${prMessages.length} PRs and ${commitMessages.length} commits. Generating summary...`
    );

    // Generate summary using Hugging Face model
    const summary = await huggingFaceService.summarizeWork(
      prMessages,
      commitMessages,
      startDate,
      endDate
    );

    res.json({
      username,
      startDate,
      endDate,
      summary,
      stats: {
        totalPRs: prMessages.length,
        totalCommits: commitMessages.length,
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error generating summary:", errorMessage);
    res.status(500).json({
      error: errorMessage || "Failed to generate summary",
    });
  }
};

export const summarizeWorkFromData = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { commits, pullRequests, startDate, endDate } = req.body;

    if (!startDate || !endDate) {
      res.status(400).json({
        error: "startDate and endDate are required in request body",
      });
      return;
    }

    // Transform commits to the format expected by summarizeWork
    const commitMessages =
      commits?.map((commit: any) => ({
        message: commit.commit?.message || commit.message || "",
        repo: commit.repository?.full_name || commit.repo || "",
      })) || [];

    // Transform pull requests to the format expected by summarizeWork
    const prMessages =
      pullRequests?.map((pr: any) => ({
        title: pr.title || "",
        body: pr.body || "",
        repo: pr.repository?.full_name || pr.repo || "",
      })) || [];

    console.log(
      `Generating summary from provided data: ${prMessages.length} PRs and ${commitMessages.length} commits...`
    );

    // Generate summary using Hugging Face model
    const summary = await huggingFaceService.summarizeWork(
      prMessages,
      commitMessages,
      startDate,
      endDate
    );

    res.json({
      startDate,
      endDate,
      summary,
      stats: {
        totalPRs: prMessages.length,
        totalCommits: commitMessages.length,
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error generating summary from data:", errorMessage);
    res.status(500).json({
      error: errorMessage || "Failed to generate summary",
    });
  }
};
