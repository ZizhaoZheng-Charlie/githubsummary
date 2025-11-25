import React from "react";

type FilterType = "all" | "commits" | "pullrequests";

interface DisplayFilterProps {
  value: FilterType;
  onChange: (value: FilterType) => void;
}

export const DisplayFilter: React.FC<DisplayFilterProps> = ({
  value,
  onChange,
}) => {
  return (
    <div className="flex gap-3">
      <button
        className={`px-6 py-3 rounded-lg text-base font-medium transition-all duration-200 ${
          value === "all"
            ? "bg-indigo-600 text-white"
            : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
        }`}
        onClick={() => onChange("all")}
      >
        All
      </button>
      <button
        className={`px-6 py-3 rounded-lg text-base font-medium transition-all duration-200 ${
          value === "commits"
            ? "bg-indigo-600 text-white"
            : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
        }`}
        onClick={() => onChange("commits")}
      >
        Commits
      </button>
      <button
        className={`px-6 py-3 rounded-lg text-base font-medium transition-all duration-200 ${
          value === "pullrequests"
            ? "bg-indigo-600 text-white"
            : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
        }`}
        onClick={() => onChange("pullrequests")}
      >
        Pull Requests
      </button>
    </div>
  );
};
