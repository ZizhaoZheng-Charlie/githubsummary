export interface GitHubCommit {
  sha: string;
  commit: {
    message: string;
    author: {
      name: string;
      email: string;
      date: string;
    };
  };
  author: {
    login: string;
    avatar_url: string;
  };
  repository: {
    name: string;
    full_name: string;
    html_url: string;
  };
  html_url: string;
}

export interface GitHubEvent {
  id: string;
  type: string;
  created_at: string;
  repo: {
    name: string;
    url: string;
  };
  payload: {
    action?: string;
    ref?: string;
    commits?: Array<{
      message: string;
      sha: string;
    }>;
  };
}

export interface GitHubUser {
  login: string;
  name: string;
  avatar_url: string;
  html_url: string;
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  title: string;
  body: string;
  state: "open" | "closed";
  created_at: string;
  updated_at: string;
  merged_at: string | null;
  html_url: string;
  user: {
    login: string;
    avatar_url: string;
  };
  head: {
    ref: string;
    sha: string;
  };
  base: {
    ref: string;
    sha: string;
  };
  repository?: {
    name: string;
    full_name: string;
    html_url: string;
  };
}

export interface RepositoryWithCommits {
  repo: string;
  full_name: string;
  html_url: string;
  commits: GitHubCommit[];
  pullRequests?: GitHubPullRequest[];
}

export interface WeeklyActivity {
  user: GitHubUser;
  weekStart: string;
  weekEnd: string;
  totalRepositories: number;
  repositories: RepositoryWithCommits[];
  totalPullRequests?: number;
}

export interface UserWeeklyReport {
  user: {
    login: string;
    html_url: string;
    avatar_url?: string;
  };
  weekStart: string;
  weekEnd: string;
  totalRepositories: number;
  repositories: RepositoryWithCommits[];
  commits: GitHubCommit[];
  pullRequests: GitHubPullRequest[];
  totalCommits: number;
  totalPullRequests: number;
  summary: {
    commitsByDay: Record<string, number>;
    pullRequestsByDay: Record<string, number>;
    mostActiveDay: string;
  };
}

export interface SummarizeWorkResponse {
  username: string;
  startDate: string;
  endDate: string;
  summary: string;
  stats: {
    totalPRs: number;
    totalCommits: number;
  };
}

export type FilterType = "all" | "commits" | "pullrequests";
export type ActivityType = "commits" | "pullrequests" | "all";
export type ReportMode = "my-activity" | "user-activity";