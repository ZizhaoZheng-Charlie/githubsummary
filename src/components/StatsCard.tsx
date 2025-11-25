import React from "react";
import { formatDate } from "../utils/github";
import type { WeeklyActivity, UserWeeklyReport } from "../types/github";

type ReportMode = "my-activity" | "user-activity";

interface StatsCardProps {
  mode: ReportMode;
  data: WeeklyActivity | UserWeeklyReport;
}

export const StatsCard: React.FC<StatsCardProps> = ({ mode, data }) => {
  const totalCommits =
    mode === "my-activity"
      ? (data as WeeklyActivity).repositories?.reduce(
          (sum, repo) => sum + (repo.commits?.length || 0),
          0
        ) || 0
      : (data as UserWeeklyReport).totalCommits;

  const totalPullRequests =
    mode === "my-activity"
      ? (data as WeeklyActivity).totalPullRequests || 0
      : (data as UserWeeklyReport).totalPullRequests;

  return (
    <div className="bg-indigo-500/10 p-5 rounded-lg mb-6 border border-indigo-500/20">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-1">
            Period
          </p>
          <p className="text-sm font-medium m-0">
            {formatDate(data.weekStart)} - {formatDate(data.weekEnd)}
          </p>
        </div>
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-1">
            Repositories
          </p>
          <p className="text-2xl font-bold m-0">{data.totalRepositories}</p>
        </div>
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-1">
            Commits
          </p>
          <p className="text-2xl font-bold m-0">{totalCommits}</p>
        </div>
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-1">
            Pull Requests
          </p>
          <p className="text-2xl font-bold m-0">{totalPullRequests}</p>
        </div>
      </div>
    </div>
  );
};
