import React, { useState } from "react";
import type { RepositoryWithCommits } from "../types/github";
import { CommitItem } from "./CommitItem";
import { PullRequestItem } from "./PullRequestItem";

type FilterType = "all" | "commits" | "pullrequests";

interface RepositoryCardProps {
  repo: RepositoryWithCommits;
  filter: FilterType;
}

export const RepositoryCard: React.FC<RepositoryCardProps> = ({
  repo,
  filter,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const hasCommits = repo.commits && repo.commits.length > 0;
  const hasPullRequests = repo.pullRequests && repo.pullRequests.length > 0;
  const shouldShowContent =
    (filter === "all" || filter === "commits") && hasCommits
      ? true
      : (filter === "all" || filter === "pullrequests") && hasPullRequests
        ? true
        : false;

  return (
    <div className="bg-indigo-500/5 rounded-lg border border-indigo-500/20 p-5">
      <div
        className="flex items-center justify-between mb-4 flex-wrap gap-2 cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2 flex-1">
          <svg
            className={`w-5 h-5 text-indigo-400 transition-transform ${
              isOpen ? "rotate-90" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-lg font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            {repo.full_name}
          </a>
        </div>
        <div className="flex gap-3 text-sm text-white/60">
          <span>
            {repo.commits.length} commit{repo.commits.length !== 1 ? "s" : ""}
          </span>
          {repo.pullRequests && repo.pullRequests.length > 0 && (
            <span>
              {repo.pullRequests.length} PR
              {repo.pullRequests.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {isOpen && shouldShowContent && (
        <>
          {(filter === "all" || filter === "commits") &&
            repo.commits &&
            repo.commits.length > 0 && (
              <div className="space-y-3 mb-6">
                <h5 className="text-sm font-semibold text-white/80 uppercase tracking-wide">
                  Commits
                </h5>
                {repo.commits.map((commit) => (
                  <CommitItem key={commit.sha} commit={commit} />
                ))}
              </div>
            )}

          {(filter === "all" || filter === "pullrequests") &&
            repo.pullRequests &&
            repo.pullRequests.length > 0 && (
              <div className="space-y-3">
                <h5 className="text-sm font-semibold text-white/80 uppercase tracking-wide">
                  Pull Requests
                </h5>
                {repo.pullRequests.map((pr) => (
                  <PullRequestItem key={pr.id} pr={pr} />
                ))}
              </div>
            )}
        </>
      )}
    </div>
  );
};
