import React from "react";

type ReportMode = "my-activity" | "user-activity";

interface ModeToggleProps {
  mode: ReportMode;
  onChange: (mode: ReportMode) => void;
  onModeChange?: () => void;
}

export const ModeToggle: React.FC<ModeToggleProps> = ({
  mode,
  onChange,
  onModeChange,
}) => {
  const handleModeChange = (newMode: ReportMode) => {
    onChange(newMode);
    if (onModeChange) {
      onModeChange();
    }
  };

  return (
    <div className="flex gap-2 p-1 bg-indigo-500/10 rounded-lg border border-indigo-500/20 w-full max-w-md">
      <button
        onClick={() => handleModeChange("my-activity")}
        className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
          mode === "my-activity"
            ? "bg-indigo-600 text-white"
            : "text-white/70 hover:text-white"
        }`}
      >
        My Activity
      </button>
      <button
        onClick={() => handleModeChange("user-activity")}
        className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
          mode === "user-activity"
            ? "bg-indigo-600 text-white"
            : "text-white/70 hover:text-white"
        }`}
      >
        User Activity
      </button>
    </div>
  );
};
