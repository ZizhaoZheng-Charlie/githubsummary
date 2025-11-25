import React, { useState, useMemo } from "react";
import { FileText } from "lucide-react";
import {
  fetchWeeklyActivity,
  fetchUserWeeklyReport,
  fetchSummarizeWorkFromData,
} from "../services/github";
import type { WeeklyActivity, UserWeeklyReport } from "../types/github";
import type { FilterType, ActivityType, ReportMode } from "../types/summary";
import { parseUsername, parseRepoFilters } from "../utils/github";
import { LoadingState } from "./LoadingState";
import { ErrorState } from "./ErrorState";
import { EmptyState } from "./EmptyState";
import { FetchForm } from "./FetchForm";
import { ReportHeader } from "./ReportHeader";
import { UserCard } from "./UserCard";
import { StatsCard } from "./StatsCard";
import { SummaryCard } from "./SummaryCard";
import { RepositoryList } from "./RepositoryList";

export const Summary: React.FC = () => {
  const [mode, setMode] = useState<ReportMode>("my-activity");
  const [activity, setActivity] = useState<WeeklyActivity | null>(null);
  const [userReport, setUserReport] = useState<UserWeeklyReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [activityType, setActivityType] = useState<ActivityType>("all");
  const [repoNameFilter, setRepoNameFilter] = useState<string>("");
  const [username, setUsername] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [summarizeLoading, setSummarizeLoading] = useState<boolean>(false);
  const [summarizeResult, setSummarizeResult] = useState<string | null>(null);
  const [summarizeError, setSummarizeError] = useState<string | null>(null);

  const handleFetch = async () => {
    try {
      setLoading(true);
      setError(null);

      if (mode === "my-activity") {
        const weeklyData = await fetchWeeklyActivity(
          repoNameFilter?.trim() || undefined,
          activityType,
          startDate?.trim() || undefined,
          endDate?.trim() || undefined
        );
        console.log("Weekly Activity Response:", weeklyData);
        setActivity(weeklyData);
        setUserReport(null);
      } else {
        // User activity mode
        const parsedUsername = parseUsername(username);
        if (!parsedUsername) {
          setError("Please enter a valid GitHub username or URL");
          setLoading(false);
          return;
        }

        const report = await fetchUserWeeklyReport(
          parsedUsername,
          repoNameFilter?.trim() || undefined,
          undefined,
          activityType,
          startDate?.trim() || undefined,
          endDate?.trim() || undefined
        );
        console.log("User Weekly Report Response:", report);
        setUserReport(report);
        setActivity(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch GitHub activity"
      );
      console.error("Error loading weekly activity:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRepositories = useMemo(() => {
    const repositories =
      mode === "my-activity"
        ? activity?.repositories
        : userReport?.repositories;
    if (!repositories) return [];

    let repos = repositories;

    // Apply type filter (commits/pullrequests/all)
    switch (filter) {
      case "commits":
        repos = repos.filter((repo) => repo.commits && repo.commits.length > 0);
        break;
      case "pullrequests":
        repos = repos.filter(
          (repo) => repo.pullRequests && repo.pullRequests.length > 0
        );
        break;
      case "all":
      default:
        break;
    }

    // Apply repo name inclusion filter (whitelist, frontend filtering)
    if (repoNameFilter && repoNameFilter.trim()) {
      const filterTerms = parseRepoFilters(repoNameFilter.trim());
      if (filterTerms.length > 0) {
        const lowerFilterTerms = filterTerms.map((term) => term.toLowerCase());
        repos = repos.filter((repo) => {
          const repoFullName = repo.full_name.toLowerCase();
          const repoName = repo.repo.toLowerCase();

          // Check if repo matches any of the filter terms - if so, include it
          const shouldInclude = lowerFilterTerms.some((filterTerm) => {
            return (
              repoFullName === filterTerm ||
              repoFullName.includes(filterTerm) ||
              repoName === filterTerm ||
              repoName.includes(filterTerm)
            );
          });

          // Return true to keep repos that match (should be included)
          return shouldInclude;
        });
      }
    }

    return repos;
  }, [
    mode,
    activity?.repositories,
    userReport?.repositories,
    filter,
    repoNameFilter,
  ]);

  const currentData = mode === "my-activity" ? activity : userReport;
  const currentUser = currentData?.user;

  const handleModeChange = (newMode: ReportMode) => {
    setMode(newMode);
    setActivity(null);
    setUserReport(null);
  };

  const handleGoBack = () => {
    setActivity(null);
    setUserReport(null);
    setError(null);
  };

  const handleErrorGoBack = () => {
    setError(null);
    setActivity(null);
  };

  const handleSummarize = async () => {
    if (!currentData) {
      return;
    }

    // Use dates from the current data (weekStart/weekEnd) or fallback to form dates
    const summaryStartDate = currentData.weekStart || startDate?.trim() || "";
    const summaryEndDate = currentData.weekEnd || endDate?.trim() || "";

    if (!summaryStartDate || !summaryEndDate) {
      setSummarizeError(
        "Start date and end date are required for summarization"
      );
      return;
    }

    try {
      setSummarizeLoading(true);
      setSummarizeError(null);
      setSummarizeResult(null);

      // Extract commits and PRs from the current data
      let commits: any[] = [];
      let pullRequests: any[] = [];

      if (mode === "my-activity" && activity) {
        // Extract commits from repositories
        activity.repositories.forEach((repo) => {
          if (repo.commits) {
            commits.push(...repo.commits);
          }
          if (repo.pullRequests) {
            pullRequests.push(...repo.pullRequests);
          }
        });
      } else if (mode === "user-activity" && userReport) {
        // Use the commits and pullRequests arrays directly
        commits = userReport.commits || [];
        pullRequests = userReport.pullRequests || [];
      }

      const result = await fetchSummarizeWorkFromData(
        commits,
        pullRequests,
        summaryStartDate,
        summaryEndDate
      );

      console.log("Summarize Response:", result);
      setSummarizeResult(result.summary);
    } catch (err) {
      setSummarizeError(
        err instanceof Error ? err.message : "Failed to generate summary"
      );
      console.error("Error generating summary:", err);
    } finally {
      setSummarizeLoading(false);
    }
  };

  // Initial state - show fetch form
  if (!currentData && !loading && !error) {
    return (
      <div className="github-summary mt-8 max-w-4xl mx-auto px-4">
        <FetchForm
          mode={mode}
          username={username}
          activityType={activityType}
          startDate={startDate}
          endDate={endDate}
          repoNameFilter={repoNameFilter}
          loading={loading}
          onModeChange={handleModeChange}
          onUsernameChange={setUsername}
          onActivityTypeChange={setActivityType}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onRepoNameFilterChange={setRepoNameFilter}
          onFetch={handleFetch}
        />
      </div>
    );
  }

  // Loading state
  if (loading) {
    return <LoadingState mode={mode} />;
  }

  // Error state
  if (error) {
    return (
      <ErrorState
        error={error}
        onGoBack={handleErrorGoBack}
        onRetry={handleFetch}
      />
    );
  }

  // Empty state
  if (!currentData) {
    return <EmptyState onFetch={handleFetch} />;
  }

  // Main report view
  return (
    <div className="github-summary mt-8 max-w-4xl mx-auto px-4 pb-12">
      <ReportHeader
        mode={mode}
        loading={loading}
        onGoBack={handleGoBack}
        onRefresh={handleFetch}
      />

      {currentUser && <UserCard user={currentUser} />}

      <StatsCard mode={mode} data={currentData} />

      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          {mode === "user-activity" && userReport ? (
            <h3 className="text-lg font-semibold m-0">Summary</h3>
          ) : (
            <h3 className="text-lg font-semibold m-0">AI Summary</h3>
          )}
          <button
            onClick={handleSummarize}
            disabled={
              summarizeLoading ||
              !currentData ||
              (!currentData.weekStart && !startDate) ||
              (!currentData.weekEnd && !endDate)
            }
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Generate AI summary"
          >
            <FileText size={16} />
            {summarizeLoading ? "Generating..." : "Generate Summary"}
          </button>
        </div>
        {summarizeError && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {summarizeError}
          </div>
        )}
        {summarizeResult && (
          <div className="mb-4 p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
            <h4 className="text-sm font-semibold mb-2 text-indigo-300">
              AI Generated Summary
            </h4>
            <p className="text-white/90 whitespace-pre-wrap m-0">
              {summarizeResult}
            </p>
          </div>
        )}
        {mode === "user-activity" && userReport && (
          <SummaryCard report={userReport} />
        )}
      </div>

      {currentData.repositories && (
        <RepositoryList
          repositories={filteredRepositories}
          filter={filter}
          repoNameFilter={repoNameFilter}
          onFilterChange={setFilter}
          onRepoNameFilterChange={setRepoNameFilter}
        />
      )}
    </div>
  );
};
