import React from "react";

type ReportMode = "my-activity" | "user-activity";

interface ReportHeaderProps {
  mode: ReportMode;
  loading: boolean;
  onGoBack: () => void;
  onRefresh: () => void;
}

export const ReportHeader: React.FC<ReportHeaderProps> = ({
  mode,
  loading,
  onGoBack,
  onRefresh,
}) => {
  return (
    <div className="flex justify-between items-center mb-6 gap-4">
      <h2 className="text-2xl font-bold m-0">
        {mode === "my-activity"
          ? "Weekly GitHub Activity Report"
          : "User Weekly Report"}
      </h2>
      <div className="flex gap-2">
        <button
          onClick={onGoBack}
          className="px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-white border border-indigo-500/30 rounded-lg text-sm font-medium transition-all duration-200"
        >
          Back to Fetch
        </button>
        <button
          onClick={onRefresh}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={loading}
        >
          {loading ? "Fetching..." : "Refresh"}
        </button>
      </div>
    </div>
  );
};
