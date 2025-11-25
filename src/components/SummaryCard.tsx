import React from "react";
import { formatDate } from "../utils/github";
import type { UserWeeklyReport } from "../types/github";

interface SummaryCardProps {
  report: UserWeeklyReport;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({ report }) => {
  return (
    <div className="bg-indigo-500/10 p-5 rounded-lg mb-6 border border-indigo-500/20">
      <h3 className="text-lg font-semibold mb-4">Summary</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-2">
            Most Active Day
          </p>
          <p className="text-lg font-semibold m-0">
            {report.summary.mostActiveDay !== "No activity"
              ? formatDate(report.summary.mostActiveDay)
              : "No activity"}
          </p>
        </div>
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-2">
            Commits by Day
          </p>
          <div className="text-sm">
            {Object.keys(report.summary.commitsByDay).length > 0 ? (
              Object.entries(report.summary.commitsByDay)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([day, count]) => (
                  <p key={day} className="m-0 text-white/80">
                    {formatDate(day)}: {count} commit{count !== 1 ? "s" : ""}
                  </p>
                ))
            ) : (
              <p className="m-0 text-white/60">No commits</p>
            )}
          </div>
        </div>
        <div>
          <p className="text-white/60 text-xs uppercase tracking-wide mb-2">
            PRs by Day
          </p>
          <div className="text-sm">
            {Object.keys(report.summary.pullRequestsByDay).length > 0 ? (
              Object.entries(report.summary.pullRequestsByDay)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([day, count]) => (
                  <p key={day} className="m-0 text-white/80">
                    {formatDate(day)}: {count} PR{count !== 1 ? "s" : ""}
                  </p>
                ))
            ) : (
              <p className="m-0 text-white/60">No PRs</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
