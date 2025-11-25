export interface GitHubApiError {
  error?: string;
  message?: string;
}

export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  html_url: string;
  name?: string;
  email?: string;
  [key: string]: any;
}

export interface GitHubEvent {
  id: string;
  type: string;
  actor: {
    login: string;
    avatar_url: string;
  };
  repo: {
    name: string;
    url: string;
  };
  created_at: string;
  payload: any;
  [key: string]: any;
}

export interface GitHubCommit {
  sha: string;
  commit: {
    author: {
      date: string;
      name: string;
      email: string;
    };
    message: string;
  };
  author?: {
    login: string;
    avatar_url: string;
  };
  html_url: string;
  [key: string]: any;
}

export interface GitHubPullRequest {
  id: number;
  number: number;
  title: string;
  state: string;
  created_at: string;
  updated_at: string;
  merged_at: string | null;
  html_url: string;
  user: {
    login: string;
    avatar_url: string;
  };
  [key: string]: any;
}

export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  owner: {
    login: string;
    avatar_url: string;
    type?: "User" | "Organization";
  };
  [key: string]: any;
}

export interface RepositoryActivity {
  repo: string;
  full_name: string;
  html_url: string;
  commits: GitHubCommit[];
  pullRequests?: GitHubPullRequest[];
}

export interface WeeklyActivityResponse {
  user: GitHubUser;
  weekStart: string;
  weekEnd: string;
  totalRepositories: number;
  repositories: RepositoryActivity[];
  totalPullRequests: number;
}

export interface FetchOptions {
  since?: string;
  per_page?: string;
  state?: string;
  affiliation?: string;
  type?: string;
}
