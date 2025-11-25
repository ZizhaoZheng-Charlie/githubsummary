import React from "react";
import { formatDate } from "../utils/github";
import type { GitHubCommit } from "../types/github";

interface CommitItemProps {
  commit: GitHubCommit;
}

export const CommitItem: React.FC<CommitItemProps> = ({ commit }) => {
  return (
    <div className="bg-indigo-500/10 p-3 rounded-lg border-l-2 border-indigo-500">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {commit.html_url ? (
            <a
              href={commit.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs bg-indigo-500/20 px-2 py-1 rounded hover:bg-indigo-500/30 transition-colors flex-shrink-0"
            >
              {commit.sha?.substring(0, 7) || commit.sha}
            </a>
          ) : (
            <span className="font-mono text-xs bg-indigo-500/20 px-2 py-1 rounded flex-shrink-0">
              {commit.sha?.substring(0, 7) || commit.sha}
            </span>
          )}
          {commit.commit?.message && (
            <p className="m-0 text-sm text-white/90 flex-1 truncate">
              {commit.commit.message.split("\n")[0]}
            </p>
          )}
        </div>
        {commit.commit?.author?.date && (
          <span className="text-white/50 text-xs whitespace-nowrap flex-shrink-0">
            {formatDate(commit.commit.author.date)}
          </span>
        )}
      </div>
    </div>
  );
};
