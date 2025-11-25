import React from "react";

type ActivityType = "commits" | "pullrequests" | "all";

interface ActivityTypeFilterProps {
  value: ActivityType;
  onChange: (value: ActivityType) => void;
}

export const ActivityTypeFilter: React.FC<ActivityTypeFilterProps> = ({
  value,
  onChange,
}) => {
  return (
    <div className="flex gap-2 justify-center">
      <button
        className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
          value === "all"
            ? "bg-indigo-600 text-white"
            : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
        }`}
        onClick={() => onChange("all")}
      >
        All
      </button>
      <button
        className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
          value === "commits"
            ? "bg-indigo-600 text-white"
            : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
        }`}
        onClick={() => onChange("commits")}
      >
        Commits Only
      </button>
      <button
        className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
          value === "pullrequests"
            ? "bg-indigo-600 text-white"
            : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
        }`}
        onClick={() => onChange("pullrequests")}
      >
        PRs Only
      </button>
    </div>
  );
};
