import {
  GitHubUser,
  GitHubEvent,
  GitHubCommit,
  GitHubPullRequest,
  GitHubRepository,
  RepositoryActivity,
  WeeklyActivityResponse,
  FetchOptions,
  GitHubApiError,
} from "../models/github.js";

const GITHUB_API_BASE = "https://api.github.com";

class GitHubService {
  private getToken(): string {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      throw new Error("GITHUB_TOKEN not configured");
    }
    return token;
  }

  /**
   * Parse a date string (YYYY-MM-DD) and return a Date object set to the beginning of the day in local timezone
   */
  private parseStartDate(dateString: string | undefined): Date {
    if (!dateString || dateString.trim() === "") {
      return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    }
    // Parse YYYY-MM-DD format and set to beginning of day in local timezone
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day, 0, 0, 0, 0);
    return date;
  }

  /**
   * Parse a date string (YYYY-MM-DD) and return a Date object set to the end of the day in local timezone
   */
  private parseEndDate(dateString: string | undefined): Date {
    if (!dateString || dateString.trim() === "") {
      const date = new Date();
      date.setHours(23, 59, 59, 999);
      return date;
    }
    // Parse YYYY-MM-DD format and set to end of day in local timezone
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day, 23, 59, 59, 999);
    return date;
  }

  private createHeaders(): HeadersInit {
    return {
      Authorization: `Bearer ${this.getToken()}`,
      "User-Agent": "weekly-activity-script",
    };
  }

  private async handleResponse<T>(
    response: globalThis.Response,
    errorContext: string
  ): Promise<T> {
    if (!response.ok) {
      // Check for rate limiting first (before reading body)
      const rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
      const rateLimitReset = response.headers.get("x-ratelimit-reset");

      if (response.status === 403 && rateLimitRemaining === "0") {
        const resetTime = rateLimitReset
          ? new Date(parseInt(rateLimitReset) * 1000).toISOString()
          : "unknown";
        throw new Error(
          `GitHub API rate limit exceeded. Reset at: ${resetTime}. Status: ${response.status} ${response.statusText}`
        );
      }

      // Read response body as text first (can only read once)
      let errorMessage = `GitHub API error while ${errorContext}: ${response.status} ${response.statusText}`;

      try {
        const text = await response.text();
        if (text && text.trim()) {
          try {
            // Try to parse as JSON
            const error: GitHubApiError = JSON.parse(text);
            errorMessage = error.error || error.message || errorMessage;
          } catch {
            // If not JSON, use the text (limit length to avoid huge error messages)
            errorMessage =
              text.length > 500 ? text.substring(0, 500) + "..." : text;
          }
        }
      } catch (parseError) {
        // If reading body fails, use default message
        console.error(`Failed to read error response body: ${parseError}`);
      }

      throw new Error(errorMessage);
    }
    return response.json();
  }

  private buildUrl(endpoint: string, options: FetchOptions = {}): string {
    const url = new URL(`${GITHUB_API_BASE}${endpoint}`);
    if (options.since) url.searchParams.set("since", options.since);
    if (options.per_page) url.searchParams.set("per_page", options.per_page);
    if (options.state) url.searchParams.set("state", options.state);
    if (options.affiliation)
      url.searchParams.set("affiliation", options.affiliation);
    if (options.type) url.searchParams.set("type", options.type);
    return url.toString();
  }

  async getUser(): Promise<GitHubUser> {
    const response = await fetch(this.buildUrl("/user"), {
      headers: this.createHeaders(),
    });
    return this.handleResponse<GitHubUser>(response, "fetching user");
  }

  async getUserEvents(options: FetchOptions = {}): Promise<GitHubEvent[]> {
    const response = await fetch(this.buildUrl("/user/events", options), {
      headers: this.createHeaders(),
    });
    return this.handleResponse<GitHubEvent[]>(response, "fetching events");
  }

  private parseLinkHeader(linkHeader: string | null): {
    next?: string;
    last?: string;
  } {
    const links: { next?: string; last?: string } = {};
    if (!linkHeader) return links;

    const linkPattern = /<([^>]+)>;\s*rel="([^"]+)"/g;
    let match;
    while ((match = linkPattern.exec(linkHeader)) !== null) {
      const url = match[1];
      const rel = match[2];
      if (rel === "next") links.next = url;
      if (rel === "last") links.last = url;
    }
    return links;
  }

  async getRepositoryCommits(
    owner: string,
    repo: string,
    options: FetchOptions = {}
  ): Promise<GitHubCommit[]> {
    const allCommits: GitHubCommit[] = [];
    const weekStartTime = options.since
      ? new Date(options.since).getTime()
      : null;
    let url: string | undefined = this.buildUrl(
      `/repos/${owner}/${repo}/commits`,
      { ...options, per_page: "100" }
    );

    while (url) {
      const response = await fetch(url, {
        headers: this.createHeaders(),
      });

      if (!response.ok) {
        await this.handleResponse<GitHubCommit[]>(response, "fetching commits");
        break;
      }

      const commits: GitHubCommit[] = await response.json();

      // If we have a week start time, filter commits and stop if we've gone past the week
      if (weekStartTime) {
        const weekCommits: GitHubCommit[] = [];
        for (const commit of commits) {
          const commitTime = new Date(commit.commit.author.date).getTime();
          if (commitTime >= weekStartTime) {
            weekCommits.push(commit);
          } else {
            // We've reached commits older than the week, stop paginating
            url = undefined;
            break;
          }
        }
        allCommits.push(...weekCommits);

        // If we didn't get a full page of commits within the week, we're done
        if (weekCommits.length < commits.length) {
          break;
        }
      } else {
        allCommits.push(...commits);
      }

      // Check for next page in Link header
      const linkHeader = response.headers.get("Link");
      const links = this.parseLinkHeader(linkHeader);

      if (links.next) {
        // If we have weekStartTime, only continue if we got a full page
        // (meaning there might be more commits within the week)
        if (weekStartTime && commits.length < 100) {
          url = undefined;
        } else {
          url = links.next;
        }
      } else {
        url = undefined;
      }
    }

    return allCommits;
  }

  async getRepositoryPullRequests(
    owner: string,
    repo: string,
    options: FetchOptions = {}
  ): Promise<GitHubPullRequest[]> {
    const defaultOptions: FetchOptions = { state: "all", ...options };
    const response = await fetch(
      this.buildUrl(`/repos/${owner}/${repo}/pulls`, defaultOptions),
      {
        headers: this.createHeaders(),
      }
    );
    return this.handleResponse<GitHubPullRequest[]>(
      response,
      "fetching pull requests"
    );
  }

  async getUserRepositories(limit?: number): Promise<GitHubRepository[]> {
    const allRepos: GitHubRepository[] = [];
    // Include all affiliations: owner, collaborator, and organization_member
    // This ensures we get all repos the user has access to, not just ones they own
    // Note: Cannot use both 'type' and 'affiliation' parameters together per GitHub API
    let url: string | undefined = this.buildUrl("/user/repos", {
      per_page: "100",
      affiliation: "owner,collaborator,organization_member",
    });

    while (url) {
      const response = await fetch(url, {
        headers: this.createHeaders(),
      });

      if (!response.ok) {
        await this.handleResponse<GitHubRepository[]>(
          response,
          "fetching repositories"
        );
        break;
      }

      const repos: GitHubRepository[] = await response.json();
      allRepos.push(...repos);


      // Check for next page in Link header
      const linkHeader = response.headers.get("Link");
      const links = this.parseLinkHeader(linkHeader);

      if (links.next) {
        url = links.next;
      } else {
        url = undefined;
      }
    }

    // Log breakdown of repos by owner type (user vs organization)
    if (allRepos.length > 0) {
      const userOwned = allRepos.filter(
        (repo) => repo.owner?.type === "User"
      ).length;
      const orgOwned = allRepos.filter(
        (repo) => repo.owner?.type === "Organization"
      ).length;
      console.log(
        `[getUserRepositories] Repository breakdown: ${userOwned} user-owned, ${orgOwned} organization-owned (total: ${allRepos.length})`
      );
    }

    return allRepos;
  }

  /**
   * Discover repositories from user events where they've contributed
   * This finds repos the user has pushed to or created PRs in, even if not a direct collaborator
   */
  async discoverRepositoriesFromEvents(since?: string): Promise<Set<string>> {
    const repoSet = new Set<string>();
    try {
      // Fetch user events to find repositories they've contributed to
      const events = await this.getUserEvents({ since, per_page: "100" });

      // Look for PushEvent and PullRequestEvent to find repos
      for (const event of events) {
        if (
          (event.type === "PushEvent" || event.type === "PullRequestEvent") &&
          event.repo?.name
        ) {
          repoSet.add(event.repo.name);
        }
      }

      console.log(
        `[discoverRepositoriesFromEvents] Found ${repoSet.size} unique repositories from events`
      );
    } catch (error) {
      console.warn(
        "Error discovering repositories from events:",
        error instanceof Error ? error.message : String(error)
      );
    }
    return repoSet;
  }

  /**
   * Get repository details for a list of repo full names (owner/repo)
   */
  async getRepositoriesByFullNames(
    repoFullNames: string[]
  ): Promise<GitHubRepository[]> {
    const repos: GitHubRepository[] = [];

    for (const fullName of repoFullNames) {
      try {
        const [owner, repo] = fullName.split("/");
        if (!owner || !repo) continue;

        const response = await fetch(this.buildUrl(`/repos/${owner}/${repo}`), {
          headers: this.createHeaders(),
        });

        if (response.ok) {
          const repoData = await response.json();
          repos.push(repoData);
        } else if (response.status === 404) {
          // Repo might be private or doesn't exist, skip
          console.warn(`Repository ${fullName} not accessible (404)`);
        }

        // Small delay to avoid rate limits
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        console.warn(
          `Error fetching repository ${fullName}:`,
          error instanceof Error ? error.message : String(error)
        );
      }
    }

    return repos;
  }

  async getUserRepositoriesByUsername(
    username: string,
    limit?: number
  ): Promise<GitHubRepository[]> {
    const allRepos: GitHubRepository[] = [];
    let url: string | undefined = this.buildUrl(`/users/${username}/repos`, {
      per_page: "100",
    });

    while (url) {
      const response = await fetch(url, {
        headers: this.createHeaders(),
      });

      if (!response.ok) {
        await this.handleResponse<GitHubRepository[]>(
          response,
          `fetching repositories for user ${username}`
        );
        break;
      }

      const repos: GitHubRepository[] = await response.json();
      allRepos.push(...repos);

      // Stop if we've reached the limit
      if (limit && allRepos.length >= limit) {
        return allRepos.slice(0, limit);
      }

      // Check for next page in Link header
      const linkHeader = response.headers.get("Link");
      const links = this.parseLinkHeader(linkHeader);

      if (links.next) {
        url = links.next;
      } else {
        url = undefined;
      }
    }

    return allRepos;
  }

  async searchUserRepositories(
    searchTerm: string,
    limit: number = 50
  ): Promise<GitHubRepository[]> {
    // Use GitHub search API to find repos matching the search term
    // For better results, we'll search by name and also check full_name
    try {
      const user = await this.getUser();
      // Search for repos where name contains the term
      const query = `user:${user.login} ${searchTerm} in:name`;
      const encodedQuery = encodeURIComponent(query);

      const url = `${GITHUB_API_BASE}/search/repositories?q=${encodedQuery}&per_page=${Math.min(limit, 100)}&sort=updated`;

      const response = await fetch(url, {
        headers: this.createHeaders(),
      });

      if (!response.ok) {
        // If search fails (e.g., rate limit or invalid query), fall back
        console.warn("Search API failed, falling back to filtered repo list");
        const allRepos = await this.getUserRepositories(limit * 3);
        const filterTerm = searchTerm.toLowerCase();
        return allRepos
          .filter(
            (repo) =>
              repo.full_name.toLowerCase().includes(filterTerm) ||
              repo.name.toLowerCase().includes(filterTerm)
          )
          .slice(0, limit);
      }

      const searchResult = await response.json();
      const searchRepos = (searchResult.items || []) as GitHubRepository[];

      // Also filter by full_name to catch owner/repo matches
      const filterTerm = searchTerm.toLowerCase();
      return searchRepos
        .filter(
          (repo) =>
            repo.full_name.toLowerCase().includes(filterTerm) ||
            repo.name.toLowerCase().includes(filterTerm)
        )
        .slice(0, limit);
    } catch (error) {
      // If search fails, fall back to fetching repos and filtering
      console.warn(
        "Search API error, falling back to filtered repo list:",
        error
      );
      const allRepos = await this.getUserRepositories(limit * 3);
      const filterTerm = searchTerm.toLowerCase();
      return allRepos
        .filter(
          (repo) =>
            repo.full_name.toLowerCase().includes(filterTerm) ||
            repo.name.toLowerCase().includes(filterTerm)
        )
        .slice(0, limit);
    }
  }

  private parseRepoFilters(filterString: string): string[] {
    // Parse newline-separated repo names
    // Supports formats like:
    // - "repo1\nrepo2" (one per line)
    // - "owner/repo1\nowner/repo2"
    // - "https://github.com/owner/repo1" or full GitHub URLs
    return filterString
      .split(/\n/)
      .map((term) => {
        const trimmed = term.trim();
        if (!trimmed) return null;

        // Extract repo name from GitHub URL
        // Matches: https://github.com/owner/repo or github.com/owner/repo
        const urlMatch = trimmed.match(/github\.com[/:]([^/]+)\/([^/\s]+)/i);
        if (urlMatch) {
          return `${urlMatch[1]}/${urlMatch[2]}`;
        }

        // Remove trailing .git if present
        if (trimmed.endsWith(".git")) {
          return trimmed.slice(0, -4);
        }

        return trimmed;
      })
      .filter((term): term is string => term !== null && term.length > 0);
  }

  async getWeeklyActivity(
    repoNameFilter?: string,
    maxRepos: number = 100,
    activityType: "commits" | "pullrequests" | "all" = "all",
    startDate?: string,
    endDate?: string
  ): Promise<WeeklyActivityResponse> {
    // Parse dates properly, handling empty strings and setting correct time boundaries
    const start = this.parseStartDate(startDate);
    const end = this.parseEndDate(endDate);

    // Validate date range
    if (start.getTime() > end.getTime()) {
      throw new Error("Start date cannot be after end date");
    }

    const since = start.toISOString();
    const startTime = start.getTime();
    const endTime = end.getTime();

    console.log("Date range for getWeeklyActivity:", {
      startDate: startDate || "default (7 days ago)",
      endDate: endDate || "default (today)",
      parsedStart: start.toISOString(),
      parsedEnd: end.toISOString(),
      startTime,
      endTime,
      rangeDays: Math.round((endTime - startTime) / (1000 * 60 * 60 * 24)),
    });

    try {
      // Fetch authenticated user
      const user = await this.getUser();

      // Fetch repos from /user/repos (repos with direct access)
      let reposFromAccess: GitHubRepository[] = [];
      if (repoNameFilter && repoNameFilter.trim()) {
        const filterTerms = this.parseRepoFilters(repoNameFilter.trim());

        if (filterTerms.length === 0) {
          // Empty filter, fetch all repos (no limit) to ensure we don't miss any
          reposFromAccess = await this.getUserRepositories();
        } else {
          // Fetch all repos and include only those matching filter terms
          const allRepos = await this.getUserRepositories();
          console.log(
            `Fetched ${allRepos.length} total repositories for filtering`
          );
          const lowerFilterTerms = filterTerms.map((term) =>
            term.toLowerCase()
          );

          // Include only repos that match any of the filter terms
          reposFromAccess = allRepos
            .filter((repo) => {
              const repoFullName = repo.full_name.toLowerCase();
              const repoName = repo.name.toLowerCase();

              // Check if repo matches any of the filter terms - if so, include it
              const shouldInclude = lowerFilterTerms.some((filterTerm) => {
                // Support both full_name (owner/repo) and just repo name
                return (
                  repoFullName === filterTerm ||
                  repoFullName.includes(filterTerm) ||
                  repoName === filterTerm ||
                  repoName.includes(filterTerm)
                );
              });

              // Return true to keep repos that match (should be included)
              return shouldInclude;
            })
            .slice(0, maxRepos);
          console.log(
            `Filtered to ${reposFromAccess.length} repositories matching filter terms`
          );
        }
      } else {
        // When no filter is specified, fetch all repos (no limit) to ensure we don't miss any
        // This is important for users who are collaborators on repos they don't own
        reposFromAccess = await this.getUserRepositories();
        console.log(
          `Fetched ${reposFromAccess.length} total repositories from /user/repos`
        );
      }

      // Also discover repositories from events (where user contributed but might not be collaborator)
      console.log("Discovering additional repositories from user events...");
      const eventRepos = await this.discoverRepositoriesFromEvents(since);

      // Get repository details for repos found in events that aren't already in our list
      const existingRepoNames = new Set(
        reposFromAccess.map((r) => r.full_name.toLowerCase())
      );
      const newRepoNames = Array.from(eventRepos).filter(
        (repoName) => !existingRepoNames.has(repoName.toLowerCase())
      );

      let reposFromEvents: GitHubRepository[] = [];
      if (newRepoNames.length > 0) {
        console.log(
          `Found ${newRepoNames.length} additional repositories from events: ${newRepoNames.slice(0, 5).join(", ")}${newRepoNames.length > 5 ? "..." : ""}`
        );
        reposFromEvents = await this.getRepositoriesByFullNames(newRepoNames);
        console.log(
          `Successfully fetched ${reposFromEvents.length} repository details from events`
        );
      }

      // Merge repositories from both sources, avoiding duplicates
      const repoMap = new Map<string, GitHubRepository>();
      for (const repo of reposFromAccess) {
        repoMap.set(repo.full_name.toLowerCase(), repo);
      }
      for (const repo of reposFromEvents) {
        if (!repoMap.has(repo.full_name.toLowerCase())) {
          repoMap.set(repo.full_name.toLowerCase(), repo);
        }
      }

      const repos = Array.from(repoMap.values());
      console.log(
        `Total unique repositories: ${repos.length} (${reposFromAccess.length} from access, ${reposFromEvents.length} from events)`
      );

      if (!repos || repos.length === 0) {
        return {
          user,
          weekStart: since,
          weekEnd: end.toISOString(),
          totalRepositories: 0,
          repositories: [],
          totalPullRequests: 0,
        };
      }

      const commitResults: RepositoryActivity[] = [];

      // Process repos with better error handling and rate limit awareness
      for (let i = 0; i < repos.length; i++) {
        const repo = repos[i];

        // Add a small delay to avoid hitting rate limits too quickly
        if (i > 0 && i % 10 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }

        // Fetch commits (only if activityType is 'commits' or 'all')
        let userCommits: GitHubCommit[] = [];
        if (activityType === "commits" || activityType === "all") {
          try {
            const commits = await this.getRepositoryCommits(
              repo.owner.login,
              repo.name,
              { since }
            );
            // Only include commits made by logged-in user within date range
            userCommits = commits.filter((c) => {
              const commitTime = new Date(c.commit.author.date).getTime();
              return (
                c.author?.login === user.login &&
                commitTime >= startTime &&
                commitTime <= endTime
              );
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : String(error);
            // Skip 404 errors (repo might not exist or be private)
            if (errorMessage.includes("404")) {
              console.warn(
                `Repository ${repo.full_name} not found or inaccessible`
              );
            } else {
              console.error(
                `Error fetching commits for ${repo.full_name}:`,
                errorMessage
              );
            }
          }
        }

        // Fetch pull requests created or updated in the last week (only if activityType is 'pullrequests' or 'all')
        let userPullRequests: GitHubPullRequest[] = [];
        if (activityType === "pullrequests" || activityType === "all") {
          try {
            const pulls = await this.getRepositoryPullRequests(
              repo.owner.login,
              repo.name,
              { per_page: "100" }
            );

            // Filter PRs created or updated by the user within date range
            userPullRequests = pulls.filter((pr) => {
              const createdTime = new Date(pr.created_at).getTime();
              const updatedTime = new Date(pr.updated_at).getTime();
              const isUserPR = pr.user?.login === user.login;
              const isInRange =
                (createdTime >= startTime && createdTime <= endTime) ||
                (updatedTime >= startTime && updatedTime <= endTime);
              return isUserPR && isInRange;
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : String(error);
            // Skip 404 errors (repo might not exist or be private)
            if (errorMessage.includes("404")) {
              console.warn(
                `Repository ${repo.full_name} not found or inaccessible for PRs`
              );
            } else {
              console.error(
                `Error fetching pull requests for ${repo.full_name}:`,
                errorMessage
              );
            }
          }
        }

        if (userCommits.length > 0 || userPullRequests.length > 0) {
          commitResults.push({
            repo: repo.name,
            full_name: repo.full_name,
            html_url: repo.html_url,
            commits: userCommits,
            pullRequests:
              userPullRequests.length > 0 ? userPullRequests : undefined,
          });
        }
      }

      // Sort newest first
      const sorted = commitResults.sort((a, b) => {
        if (a.commits.length === 0 && b.commits.length === 0) return 0;
        if (a.commits.length === 0) return 1;
        if (b.commits.length === 0) return -1;
        const adate = new Date(a.commits[0].commit.author.date).getTime();
        const bdate = new Date(b.commits[0].commit.author.date).getTime();
        return bdate - adate;
      });

      const totalPullRequests = sorted.reduce(
        (sum, repo) => sum + (repo.pullRequests?.length || 0),
        0
      );

      return {
        user,
        weekStart: since,
        weekEnd: end.toISOString(),
        totalRepositories: sorted.length,
        repositories: sorted,
        totalPullRequests,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error("Error in getWeeklyActivity:", errorMessage);
      throw new Error(`Failed to fetch weekly activity: ${errorMessage}`);
    }
  }

  async getUserWeeklyReport(
    username: string,
    repoNameFilter?: string,
    maxRepos: number = 100,
    activityType: "commits" | "pullrequests" | "all" = "all",
    startDate?: string,
    endDate?: string
  ): Promise<{
    user: { login: string; html_url: string; avatar_url?: string };
    weekStart: string;
    weekEnd: string;
    totalRepositories: number;
    repositories: Array<{
      repo: string;
      full_name: string;
      html_url: string;
      commits: GitHubCommit[];
      pullRequests?: GitHubPullRequest[];
    }>;
    commits: GitHubCommit[];
    pullRequests: GitHubPullRequest[];
    totalCommits: number;
    totalPullRequests: number;
    summary: {
      commitsByDay: Record<string, number>;
      pullRequestsByDay: Record<string, number>;
      mostActiveDay: string;
    };
  }> {
    // Parse dates properly, handling empty strings and setting correct time boundaries
    const start = this.parseStartDate(startDate);
    const end = this.parseEndDate(endDate);

    // Validate date range
    if (start.getTime() > end.getTime()) {
      throw new Error("Start date cannot be after end date");
    }

    const since = start.toISOString();
    const startTime = start.getTime();
    const endTime = end.getTime();

    console.log("Date range for getUserWeeklyReport:", {
      username,
      startDate: startDate || "default (7 days ago)",
      endDate: endDate || "default (today)",
      parsedStart: start.toISOString(),
      parsedEnd: end.toISOString(),
      startTime,
      endTime,
      rangeDays: Math.round((endTime - startTime) / (1000 * 60 * 60 * 24)),
    });

    try {
      // Fetch user info to get avatar_url
      let userAvatarUrl: string | undefined;
      try {
        const userResponse = await fetch(
          `${GITHUB_API_BASE}/users/${username}`,
          {
            headers: this.createHeaders(),
          }
        );
        if (userResponse.ok) {
          const userInfo = (await userResponse.json()) as GitHubUser;
          userAvatarUrl = userInfo.avatar_url;
        }
      } catch (error) {
        // If user fetch fails, continue without avatar
        console.warn(`Could not fetch user info for ${username}:`, error);
      }

      // Fetch repos - handle inclusion filters (whitelist, same logic as getWeeklyActivity)
      let repos: GitHubRepository[];
      if (repoNameFilter && repoNameFilter.trim()) {
        const filterTerms = this.parseRepoFilters(repoNameFilter.trim());

        if (filterTerms.length === 0) {
          // Empty filter, fetch all repos (no limit) to ensure we don't miss any
          repos = await this.getUserRepositoriesByUsername(username);
        } else {
          // Fetch all repos and include only those matching filter terms
          // Fetch all repos to ensure we can find the ones we want
          const allRepos = await this.getUserRepositoriesByUsername(username);
          const lowerFilterTerms = filterTerms.map((term) =>
            term.toLowerCase()
          );

          // Include only repos that match any of the filter terms
          repos = allRepos
            .filter((repo) => {
              const repoFullName = repo.full_name.toLowerCase();
              const repoName = repo.name.toLowerCase();

              // Check if repo matches any of the filter terms - if so, include it
              const shouldInclude = lowerFilterTerms.some((filterTerm) => {
                return (
                  repoFullName === filterTerm ||
                  repoFullName.includes(filterTerm) ||
                  repoName === filterTerm ||
                  repoName.includes(filterTerm)
                );
              });

              // Return true to keep repos that match (should be included)
              return shouldInclude;
            })
            .slice(0, maxRepos);
        }
      } else {
        // Fetch repos with limit to avoid processing too many
        repos = await this.getUserRepositoriesByUsername(username, maxRepos);
      }

      if (!repos || repos.length === 0) {
        return {
          user: {
            login: username,
            html_url: `https://github.com/${username}`,
            avatar_url: userAvatarUrl,
          },
          weekStart: since,
          weekEnd: end.toISOString(),
          totalRepositories: 0,
          repositories: [],
          commits: [],
          pullRequests: [],
          totalCommits: 0,
          totalPullRequests: 0,
          summary: {
            commitsByDay: {},
            pullRequestsByDay: {},
            mostActiveDay: "No activity",
          },
        };
      }

      const allUserCommits: GitHubCommit[] = [];
      const allUserPullRequests: GitHubPullRequest[] = [];
      const repositoryActivities: Array<{
        repo: string;
        full_name: string;
        html_url: string;
        commits: GitHubCommit[];
        pullRequests?: GitHubPullRequest[];
      }> = [];

      // Process repos with better error handling and rate limit awareness
      for (let i = 0; i < repos.length; i++) {
        const repo = repos[i];

        // Add a small delay to avoid hitting rate limits too quickly
        if (i > 0 && i % 10 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }

        // Fetch commits (only if activityType is 'commits' or 'all')
        let userCommits: GitHubCommit[] = [];
        if (activityType === "commits" || activityType === "all") {
          try {
            const commits = await this.getRepositoryCommits(
              repo.owner.login,
              repo.name,
              { since }
            );
            // Only include commits made by the specified user within date range
            userCommits = commits.filter((c) => {
              const commitTime = new Date(c.commit.author.date).getTime();
              return (
                c.author?.login?.toLowerCase() === username.toLowerCase() &&
                commitTime >= startTime &&
                commitTime <= endTime
              );
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : String(error);
            // Skip 404 errors (repo might not exist or be private)
            if (errorMessage.includes("404")) {
              console.warn(
                `Repository ${repo.full_name} not found or inaccessible`
              );
            } else {
              console.error(
                `Error fetching commits for ${repo.full_name}:`,
                errorMessage
              );
            }
          }
        }

        // Fetch pull requests created or updated in the last week (only if activityType is 'pullrequests' or 'all')
        let userPullRequests: GitHubPullRequest[] = [];
        if (activityType === "pullrequests" || activityType === "all") {
          try {
            const pulls = await this.getRepositoryPullRequests(
              repo.owner.login,
              repo.name,
              { per_page: "100" }
            );

            // Filter PRs created or updated by the specified user within date range
            userPullRequests = pulls.filter((pr) => {
              const createdTime = new Date(pr.created_at).getTime();
              const updatedTime = new Date(pr.updated_at).getTime();
              const isUserPR =
                pr.user?.login?.toLowerCase() === username.toLowerCase();
              const isInRange =
                (createdTime >= startTime && createdTime <= endTime) ||
                (updatedTime >= startTime && updatedTime <= endTime);
              return isUserPR && isInRange;
            });
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : String(error);
            // Skip 404 errors (repo might not exist or be private)
            if (errorMessage.includes("404")) {
              console.warn(
                `Repository ${repo.full_name} not found or inaccessible for PRs`
              );
            } else {
              console.error(
                `Error fetching pull requests for ${repo.full_name}:`,
                errorMessage
              );
            }
          }
        }

        if (userCommits.length > 0 || userPullRequests.length > 0) {
          repositoryActivities.push({
            repo: repo.name,
            full_name: repo.full_name,
            html_url: repo.html_url,
            commits: userCommits,
            pullRequests:
              userPullRequests.length > 0 ? userPullRequests : undefined,
          });
          allUserCommits.push(...userCommits);
          allUserPullRequests.push(...userPullRequests);
        }
      }

      // Generate summary statistics across all repos
      const commitsByDay: Record<string, number> = {};
      const pullRequestsByDay: Record<string, number> = {};

      allUserCommits.forEach((commit) => {
        const date = new Date(commit.commit.author.date)
          .toISOString()
          .split("T")[0];
        commitsByDay[date] = (commitsByDay[date] || 0) + 1;
      });

      allUserPullRequests.forEach((pr) => {
        const date = new Date(pr.created_at).toISOString().split("T")[0];
        pullRequestsByDay[date] = (pullRequestsByDay[date] || 0) + 1;
      });

      // Find most active day (combining commits and PRs)
      const allDays = new Set([
        ...Object.keys(commitsByDay),
        ...Object.keys(pullRequestsByDay),
      ]);
      let mostActiveDay = "";
      let maxActivity = 0;

      allDays.forEach((day) => {
        const activity =
          (commitsByDay[day] || 0) + (pullRequestsByDay[day] || 0);
        if (activity > maxActivity) {
          maxActivity = activity;
          mostActiveDay = day;
        }
      });

      // Sort repositories by most recent activity
      const sorted = repositoryActivities.sort((a, b) => {
        if (a.commits.length === 0 && b.commits.length === 0) return 0;
        if (a.commits.length === 0) return 1;
        if (b.commits.length === 0) return -1;
        const adate = new Date(a.commits[0].commit.author.date).getTime();
        const bdate = new Date(b.commits[0].commit.author.date).getTime();
        return bdate - adate;
      });

      return {
        user: {
          login: username,
          html_url: `https://github.com/${username}`,
          avatar_url: userAvatarUrl,
        },
        weekStart: since,
        weekEnd: end.toISOString(),
        totalRepositories: sorted.length,
        repositories: sorted,
        commits: allUserCommits,
        pullRequests: allUserPullRequests,
        totalCommits: allUserCommits.length,
        totalPullRequests: allUserPullRequests.length,
        summary: {
          commitsByDay,
          pullRequestsByDay,
          mostActiveDay: mostActiveDay || "No activity",
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(
        `Error in getUserWeeklyReport for user ${username}:`,
        errorMessage
      );
      throw new Error(`Failed to fetch weekly report: ${errorMessage}`);
    }
  }

  async getAllPullRequestMessages(
    username: string,
    repoNameFilter?: string,
    maxRepos: number = 100,
    startDate?: string,
    endDate?: string
  ): Promise<
    Array<{
      title: string;
      body: string;
      repo: string;
      created_at: string;
      html_url: string;
    }>
  > {
    const start = this.parseStartDate(startDate);
    const end = this.parseEndDate(endDate);

    if (start.getTime() > end.getTime()) {
      throw new Error("Start date cannot be after end date");
    }

    const startTime = start.getTime();
    const endTime = end.getTime();

    let repos: GitHubRepository[];
    if (repoNameFilter && repoNameFilter.trim()) {
      const filterTerms = this.parseRepoFilters(repoNameFilter.trim());
      if (filterTerms.length === 0) {
        repos = await this.getUserRepositoriesByUsername(username);
      } else {
        const allRepos = await this.getUserRepositoriesByUsername(username);
        const lowerFilterTerms = filterTerms.map((term) => term.toLowerCase());
        repos = allRepos
          .filter((repo) => {
            const repoFullName = repo.full_name.toLowerCase();
            const repoName = repo.name.toLowerCase();
            return lowerFilterTerms.some(
              (filterTerm) =>
                repoFullName === filterTerm ||
                repoFullName.includes(filterTerm) ||
                repoName === filterTerm ||
                repoName.includes(filterTerm)
            );
          })
          .slice(0, maxRepos);
      }
    } else {
      repos = await this.getUserRepositoriesByUsername(username);
    }

    const allPRMessages: Array<{
      title: string;
      body: string;
      repo: string;
      created_at: string;
      html_url: string;
    }> = [];

    for (let i = 0; i < repos.length; i++) {
      const repo = repos[i];
      if (i > 0 && i % 10 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      try {
        const pulls = await this.getRepositoryPullRequests(
          repo.owner.login,
          repo.name,
          { per_page: "100", state: "all" }
        );

        const userPRs = pulls.filter((pr) => {
          const createdTime = new Date(pr.created_at).getTime();
          const isUserPR =
            pr.user?.login?.toLowerCase() === username.toLowerCase();
          return isUserPR && createdTime >= startTime && createdTime <= endTime;
        });

        userPRs.forEach((pr) => {
          allPRMessages.push({
            title: pr.title || "",
            body: (pr as any).body || "",
            repo: repo.full_name,
            created_at: pr.created_at,
            html_url: pr.html_url,
          });
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        if (!errorMessage.includes("404")) {
          console.error(
            `Error fetching PRs for ${repo.full_name}:`,
            errorMessage
          );
        }
      }
    }

    return allPRMessages;
  }

  async getAllCommitMessages(
    username: string,
    repoNameFilter?: string,
    maxRepos: number = 100,
    startDate?: string,
    endDate?: string
  ): Promise<
    Array<{ message: string; repo: string; date: string; html_url: string }>
  > {
    const start = this.parseStartDate(startDate);
    const end = this.parseEndDate(endDate);

    if (start.getTime() > end.getTime()) {
      throw new Error("Start date cannot be after end date");
    }

    const since = start.toISOString();
    const startTime = start.getTime();
    const endTime = end.getTime();

    let repos: GitHubRepository[];
    if (repoNameFilter && repoNameFilter.trim()) {
      const filterTerms = this.parseRepoFilters(repoNameFilter.trim());
      if (filterTerms.length === 0) {
        repos = await this.getUserRepositoriesByUsername(username);
      } else {
        const allRepos = await this.getUserRepositoriesByUsername(username);
        const lowerFilterTerms = filterTerms.map((term) => term.toLowerCase());
        repos = allRepos
          .filter((repo) => {
            const repoFullName = repo.full_name.toLowerCase();
            const repoName = repo.name.toLowerCase();
            return lowerFilterTerms.some(
              (filterTerm) =>
                repoFullName === filterTerm ||
                repoFullName.includes(filterTerm) ||
                repoName === filterTerm ||
                repoName.includes(filterTerm)
            );
          })
          .slice(0, maxRepos);
      }
    } else {
      repos = await this.getUserRepositoriesByUsername(username);
    }

    const allCommitMessages: Array<{
      message: string;
      repo: string;
      date: string;
      html_url: string;
    }> = [];

    for (let i = 0; i < repos.length; i++) {
      const repo = repos[i];
      if (i > 0 && i % 10 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      try {
        const commits = await this.getRepositoryCommits(
          repo.owner.login,
          repo.name,
          { since }
        );

        const userCommits = commits.filter((c) => {
          const commitTime = new Date(c.commit.author.date).getTime();
          return (
            c.author?.login?.toLowerCase() === username.toLowerCase() &&
            commitTime >= startTime &&
            commitTime <= endTime
          );
        });

        userCommits.forEach((commit) => {
          allCommitMessages.push({
            message: commit.commit.message,
            repo: repo.full_name,
            date: commit.commit.author.date,
            html_url: commit.html_url,
          });
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        if (!errorMessage.includes("404")) {
          console.error(
            `Error fetching commits for ${repo.full_name}:`,
            errorMessage
          );
        }
      }
    }

    return allCommitMessages;
  }
}

export const githubService = new GitHubService();
