import React from "react";
import type { RepositoryWithCommits } from "../types/github";
import { DisplayFilter } from "./DisplayFilter";
import { RepoSearch } from "./RepoSearch";
import { RepositoryCard } from "./RepositoryCard";

type FilterType = "all" | "commits" | "pullrequests";

interface RepositoryListProps {
  repositories: RepositoryWithCommits[];
  filter: FilterType;
  repoNameFilter: string;
  onFilterChange: (filter: FilterType) => void;
  onRepoNameFilterChange: (value: string) => void;
}

export const RepositoryList: React.FC<RepositoryListProps> = ({
  repositories,
  filter,
  repoNameFilter,
  onFilterChange,
  onRepoNameFilterChange,
}) => {
  return (
    <div className="mt-8">
      <h3 className="text-xl font-semibold mb-4">Repositories</h3>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <DisplayFilter value={filter} onChange={onFilterChange} />

        <RepoSearch
          value={repoNameFilter}
          onChange={onRepoNameFilterChange}
          onSubmit={() => {}} // No-op since this is frontend filtering only
          placeholder="Include only these repos (one per line)&#10;Examples:&#10;repo1&#10;owner/repo2&#10;https://github.com/owner/repo3"
          isTextarea={true}
          showToggle={true}
          className="w-full sm:w-auto flex-1 sm:flex-initial"
        />
      </div>

      {repositories.length === 0 ? (
        <div className="text-center p-12 bg-indigo-500/5 rounded-lg border border-indigo-500/20">
          <p className="text-white/60 m-0">
            No{" "}
            {filter === "all"
              ? "activity"
              : filter === "commits"
                ? "commits"
                : "pull requests"}{" "}
            found for this week.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {repositories.map((repo) => (
            <RepositoryCard key={repo.full_name} repo={repo} filter={filter} />
          ))}
        </div>
      )}
    </div>
  );
};
