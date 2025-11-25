import type {
  WeeklyActivity,
  UserWeeklyReport,
  SummarizeWorkResponse,
} from "../types/github";
import { GITHUB_API_BASE } from "../constant";

export async function fetchWeeklyActivity(
  repoNameFilter?: string,
  activityType: "commits" | "pullrequests" | "all" = "all",
  startDate?: string,
  endDate?: string
): Promise<WeeklyActivity> {
  try {
    const url = new URL(
      `${GITHUB_API_BASE}/weekly-activity`,
      window.location.origin
    );
    if (repoNameFilter && repoNameFilter.trim()) {
      url.searchParams.set("repoNameFilter", repoNameFilter.trim());
    }
    if (activityType && activityType !== "all") {
      url.searchParams.set("activityType", activityType);
    }
    if (startDate) {
      url.searchParams.set("startDate", startDate);
    }
    if (endDate) {
      url.searchParams.set("endDate", endDate);
    }

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.error ||
          `GitHub API error: ${response.status} ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching weekly activity:", error);
    throw error;
  }
}

export async function fetchUserWeeklyReport(
  username: string,
  repoNameFilter?: string,
  maxRepos?: number,
  activityType: "commits" | "pullrequests" | "all" = "all",
  startDate?: string,
  endDate?: string
): Promise<UserWeeklyReport> {
  try {
    const url = new URL(
      `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/weekly-report`,
      window.location.origin
    );
    if (repoNameFilter && repoNameFilter.trim()) {
      url.searchParams.set("repoNameFilter", repoNameFilter.trim());
    }
    if (maxRepos) {
      url.searchParams.set("maxRepos", maxRepos.toString());
    }
    if (activityType && activityType !== "all") {
      url.searchParams.set("activityType", activityType);
    }
    if (startDate) {
      url.searchParams.set("startDate", startDate);
    }
    if (endDate) {
      url.searchParams.set("endDate", endDate);
    }

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.error ||
          `GitHub API error: ${response.status} ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching user weekly report:", error);
    throw error;
  }
}

export async function fetchSummarizeWork(
  username: string,
  repoNameFilter?: string,
  startDate?: string,
  endDate?: string
): Promise<SummarizeWorkResponse> {
  try {
    if (!startDate || !endDate) {
      throw new Error("startDate and endDate are required for summarization");
    }

    const url = new URL(
      `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/summarize`,
      window.location.origin
    );
    if (repoNameFilter && repoNameFilter.trim()) {
      url.searchParams.set("repoNameFilter", repoNameFilter.trim());
    }
    url.searchParams.set("startDate", startDate);
    url.searchParams.set("endDate", endDate);

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.error ||
          `GitHub API error: ${response.status} ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching summarize work:", error);
    throw error;
  }
}

export async function fetchSummarizeWorkFromData(
  commits: any[],
  pullRequests: any[],
  startDate: string,
  endDate: string
): Promise<Omit<SummarizeWorkResponse, "username">> {
  try {
    if (!startDate || !endDate) {
      throw new Error("startDate and endDate are required for summarization");
    }

    const url = new URL(`${GITHUB_API_BASE}/summarize`, window.location.origin);

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        commits,
        pullRequests,
        startDate,
        endDate,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.error ||
          `GitHub API error: ${response.status} ${response.statusText}`
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Error summarizing work from data:", error);
    throw error;
  }
}
