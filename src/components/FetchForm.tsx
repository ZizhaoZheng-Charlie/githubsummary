import React, { useState } from "react";
import type { ReportMode, ActivityType } from "../types/summary";
import { ModeToggle } from "./ModeToggle";
import { UsernameInput } from "./UsernameInput";
import { ActivityTypeFilter } from "./ActivityTypeFilter";
import { DateRangeInput } from "./DateRangeInput";
import { RepoSearch } from "./RepoSearch";

interface FetchFormProps {
  mode: ReportMode;
  username: string;
  activityType: ActivityType;
  startDate: string;
  endDate: string;
  repoNameFilter: string;
  loading: boolean;
  onModeChange: (mode: ReportMode) => void;
  onUsernameChange: (username: string) => void;
  onActivityTypeChange: (type: ActivityType) => void;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onRepoNameFilterChange: (value: string) => void;
  onFetch: () => void;
}

export const FetchForm: React.FC<FetchFormProps> = ({
  mode,
  username,
  activityType,
  startDate,
  endDate,
  repoNameFilter,
  loading,
  onModeChange,
  onUsernameChange,
  onActivityTypeChange,
  onStartDateChange,
  onEndDateChange,
  onRepoNameFilterChange,
  onFetch,
}) => {
  const [showAdvancedSearch, setShowAdvancedSearch] = useState<boolean>(false);

  const handleModeChange = () => {
    // Clear data when mode changes
  };

  const handleToggleAdvancedSearch = () => {
    setShowAdvancedSearch(!showAdvancedSearch);
  };

  return (
    <div className="flex flex-col gap-4 items-center">
      <ModeToggle
        mode={mode}
        onChange={onModeChange}
        onModeChange={handleModeChange}
      />

      {mode === "user-activity" && (
        <UsernameInput
          value={username}
          onChange={onUsernameChange}
          onEnter={onFetch}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
        <ActivityTypeFilter
          value={activityType}
          onChange={onActivityTypeChange}
        />
      </div>

      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={handleToggleAdvancedSearch}
          className="w-full flex items-center justify-between px-4 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-white rounded-lg text-sm font-medium transition-all duration-200"
        >
          <span className="text-white/80">Advanced Search</span>
          <svg
            className={`w-5 h-5 text-white/70 transition-transform duration-200 ${
              showAdvancedSearch ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {showAdvancedSearch && (
          <div className="mt-3 flex flex-col gap-4 transition-all duration-200">
            <DateRangeInput
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={onStartDateChange}
              onEndDateChange={onEndDateChange}
            />

            <RepoSearch
              value={repoNameFilter}
              onChange={onRepoNameFilterChange}
              onSubmit={onFetch}
              placeholder="Include only these repos (one per line, optional)&#10;Examples:&#10;repo1&#10;owner/repo2&#10;https://github.com/owner/repo3"
              isTextarea={true}
              showToggle={true}
              className="w-full"
            />
          </div>
        )}
      </div>

      <button
        onClick={onFetch}
        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={loading || (mode === "user-activity" && !username.trim())}
      >
        {loading
          ? "Fetching..."
          : mode === "my-activity"
            ? "Fetch My Weekly Activity"
            : "Fetch User Weekly Report"}
      </button>
    </div>
  );
};
