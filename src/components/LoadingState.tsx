import React from "react";

type ReportMode = "my-activity" | "user-activity";

interface LoadingStateProps {
  mode: ReportMode;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ mode }) => {
  return (
    <div className="github-summary mt-8 max-w-4xl mx-auto px-4">
      <div className="flex items-center gap-3 text-white/70">
        <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="m-0">
          Loading{" "}
          {mode === "my-activity"
            ? "weekly GitHub activity"
            : "user weekly report"}
          ...
        </p>
      </div>
    </div>
  );
};
