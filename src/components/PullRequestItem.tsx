import React from "react";
import { formatDate } from "../utils/github";
import type { GitHubPullRequest } from "../types/github";

interface PullRequestItemProps {
  pr: GitHubPullRequest;
}

export const PullRequestItem: React.FC<PullRequestItemProps> = ({ pr }) => {
  return (
    <div className="bg-indigo-500/10 p-3 rounded-lg border-l-2 border-indigo-500">
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <a
          href={pr.html_url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs bg-indigo-500/20 px-2 py-1 rounded font-semibold hover:bg-indigo-500/30 transition-colors"
        >
          #{pr.number}
        </a>
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
            pr.state === "open"
              ? "bg-green-500/20 text-green-400"
              : "bg-red-500/20 text-red-400"
          }`}
        >
          {pr.state}
        </span>
        {pr.merged_at && (
          <span className="bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full text-xs font-semibold uppercase">
            merged
          </span>
        )}
        {pr.updated_at && (
          <span className="text-white/50 text-xs ml-auto">
            {formatDate(pr.updated_at)}
          </span>
        )}
      </div>
      {pr.title && (
        <p className="m-0 text-sm text-white/90 font-medium">{pr.title}</p>
      )}
    </div>
  );
};
