"use client"

import type React from "react"
import { useState, useMemo } from "react"
import { fetchWeeklyActivity } from "../services/github"
import type { WeeklyActivity } from "../types/github"

type FilterType = "all" | "commits" | "pullrequests"

export const Summary: React.FC = () => {
  const [activity, setActivity] = useState<WeeklyActivity | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterType>("all")
  const [repoNameFilter, setRepoNameFilter] = useState<string>("")

  const handleFetch = async () => {
    try {
      setLoading(true)
      setError(null)
      const weeklyData = await fetchWeeklyActivity(repoNameFilter.trim() || undefined)
      setActivity(weeklyData)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch GitHub activity")
      console.error("Error loading weekly activity:", err)
    } finally {
      setLoading(false)
    }
  }

  const filteredRepositories = useMemo(() => {
    if (!activity?.repositories) return []

    // Apply type filter (commits/pullrequests/all)
    // Note: repo name filtering is now done on the backend
    switch (filter) {
      case "commits":
        return activity.repositories.filter((repo) => repo.commits && repo.commits.length > 0)
      case "pullrequests":
        return activity.repositories.filter((repo) => repo.pullRequests && repo.pullRequests.length > 0)
      case "all":
      default:
        return activity.repositories
    }
  }, [activity?.repositories, filter])

  if (!activity && !loading && !error) {
    return (
      <div className="mt-8 max-w-4xl mx-auto px-4">
        <div className="flex flex-col gap-4 items-start">
          <div className="relative w-full max-w-md">
            <input
              type="text"
              placeholder="Filter by repo name (optional)..."
              value={repoNameFilter}
              onChange={(e) => setRepoNameFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleFetch()
                }
              }}
              className="w-full px-4 py-2.5 pr-10 border-2 border-indigo-500/30 bg-indigo-500/10 text-white rounded-lg text-sm transition-all duration-200 focus:outline-none focus:bg-indigo-500/15 focus:border-indigo-500/50 placeholder:text-white/50"
            />
            {repoNameFilter && (
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white/90 transition-colors"
                onClick={() => setRepoNameFilter("")}
                title="Clear filter"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          <button
            onClick={handleFetch}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? "Fetching..." : "Fetch Weekly Activity"}
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mt-8 max-w-4xl mx-auto px-4">
        <div className="flex items-center gap-3 text-white/70">
          <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="m-0">Loading weekly GitHub activity...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mt-8 max-w-4xl mx-auto px-4">
        <div className="p-4 bg-red-500/10 rounded-lg border-l-4 border-red-500 mb-4">
          <p className="text-red-400 m-0">Error: {error}</p>
        </div>
        <button
          onClick={handleFetch}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200"
        >
          Try Again
        </button>
      </div>
    )
  }

  if (!activity) {
    return (
      <div className="mt-8 max-w-4xl mx-auto px-4">
        <p className="text-white/70 mb-4">No activity found for this week.</p>
        <button
          onClick={handleFetch}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200"
        >
          Fetch Again
        </button>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  return (
    <div className="mt-8 max-w-4xl mx-auto px-4 pb-12">
      <div className="flex justify-between items-center mb-6 gap-4">
        <h2 className="text-2xl font-bold m-0">Weekly GitHub Activity Report</h2>
        <button
          onClick={handleFetch}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={loading}
        >
          {loading ? "Fetching..." : "Refresh"}
        </button>
      </div>

      {activity.user && (
        <div className="flex items-center gap-4 p-5 bg-indigo-500/10 rounded-lg mb-6 border border-indigo-500/20">
          <img
            src={activity.user.avatar_url || "/placeholder.svg"}
            alt={activity.user.name || activity.user.login}
            className="w-14 h-14 rounded-full border-2 border-indigo-500/30"
          />
          <div>
            <h3 className="m-0 text-xl font-semibold">
              <a
                href={activity.user.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-indigo-400 transition-colors"
              >
                {activity.user.name || activity.user.login}
              </a>
            </h3>
            <p className="mt-1 mb-0 text-white/60 text-sm">@{activity.user.login}</p>
          </div>
        </div>
      )}

      <div className="bg-indigo-500/10 p-5 rounded-lg mb-6 border border-indigo-500/20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-white/60 text-xs uppercase tracking-wide mb-1">Period</p>
            <p className="text-sm font-medium m-0">
              {formatDate(activity.weekStart)} - {formatDate(activity.weekEnd)}
            </p>
          </div>
          <div>
            <p className="text-white/60 text-xs uppercase tracking-wide mb-1">Repositories</p>
            <p className="text-2xl font-bold m-0">{activity.totalRepositories}</p>
          </div>
          <div>
            <p className="text-white/60 text-xs uppercase tracking-wide mb-1">Commits</p>
            <p className="text-2xl font-bold m-0">
              {activity.repositories?.reduce((sum, repo) => sum + (repo.commits?.length || 0), 0) || 0}
            </p>
          </div>
          {activity.totalPullRequests !== undefined && (
            <div>
              <p className="text-white/60 text-xs uppercase tracking-wide mb-1">Pull Requests</p>
              <p className="text-2xl font-bold m-0">{activity.totalPullRequests}</p>
            </div>
          )}
        </div>
      </div>

      {activity.repositories && activity.repositories.length > 0 && (
        <div className="mt-8">
          <h3 className="text-xl font-semibold mb-4">Repositories</h3>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex gap-2">
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  filter === "all"
                    ? "bg-indigo-600 text-white"
                    : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
                }`}
                onClick={() => setFilter("all")}
              >
                All
              </button>
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  filter === "commits"
                    ? "bg-indigo-600 text-white"
                    : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
                }`}
                onClick={() => setFilter("commits")}
              >
                Commits
              </button>
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  filter === "pullrequests"
                    ? "bg-indigo-600 text-white"
                    : "bg-indigo-500/10 text-white/80 hover:bg-indigo-500/20 border border-indigo-500/30"
                }`}
                onClick={() => setFilter("pullrequests")}
              >
                Pull Requests
              </button>
            </div>

            <div className="relative w-full sm:w-auto">
              <input
                type="text"
                placeholder="Filter by repo name..."
                value={repoNameFilter}
                onChange={(e) => setRepoNameFilter(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleFetch()
                  }
                }}
                className="w-full sm:w-64 px-4 py-2 pr-10 border border-indigo-500/30 bg-indigo-500/10 text-white rounded-lg text-sm transition-all duration-200 focus:outline-none focus:bg-indigo-500/15 focus:border-indigo-500/50 placeholder:text-white/50"
              />
              {repoNameFilter && (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white/90 transition-colors"
                  onClick={() => {
                    setRepoNameFilter("")
                    if (activity) {
                      setTimeout(() => {
                        handleFetch()
                      }, 0)
                    }
                  }}
                  title="Clear filter and refresh"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {filteredRepositories.length === 0 ? (
            <div className="text-center p-12 bg-indigo-500/5 rounded-lg border border-indigo-500/20">
              <p className="text-white/60 m-0">
                No {filter === "all" ? "activity" : filter === "commits" ? "commits" : "pull requests"} found for this
                week.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredRepositories.map((repoData) => (
                <div key={repoData.full_name} className="bg-indigo-500/5 rounded-lg border border-indigo-500/20 p-5">
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <a
                      href={repoData.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-lg font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
                    >
                      {repoData.full_name}
                    </a>
                    <div className="flex gap-3 text-sm text-white/60">
                      <span>
                        {repoData.commits.length} commit{repoData.commits.length !== 1 ? "s" : ""}
                      </span>
                      {repoData.pullRequests && repoData.pullRequests.length > 0 && (
                        <span>
                          {repoData.pullRequests.length} PR{repoData.pullRequests.length !== 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  {(filter === "all" || filter === "commits") && repoData.commits && repoData.commits.length > 0 && (
                    <div className="space-y-3 mb-6">
                      <h5 className="text-sm font-semibold text-white/80 uppercase tracking-wide">Commits</h5>
                      {repoData.commits.map((commit) => (
                        <div key={commit.sha} className="bg-indigo-500/10 p-3 rounded-lg border-l-2 border-indigo-500">
                          <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                            {commit.html_url ? (
                              <a
                                href={commit.html_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-xs bg-indigo-500/20 px-2 py-1 rounded hover:bg-indigo-500/30 transition-colors"
                              >
                                {commit.sha?.substring(0, 7) || commit.sha}
                              </a>
                            ) : (
                              <span className="font-mono text-xs bg-indigo-500/20 px-2 py-1 rounded">
                                {commit.sha?.substring(0, 7) || commit.sha}
                              </span>
                            )}
                            {commit.commit?.author?.date && (
                              <span className="text-white/50 text-xs">{formatDate(commit.commit.author.date)}</span>
                            )}
                          </div>
                          {commit.commit?.message && (
                            <p className="m-0 text-sm text-white/90">{commit.commit.message.split("\n")[0]}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {(filter === "all" || filter === "pullrequests") &&
                    repoData.pullRequests &&
                    repoData.pullRequests.length > 0 && (
                      <div className="space-y-3">
                        <h5 className="text-sm font-semibold text-white/80 uppercase tracking-wide">Pull Requests</h5>
                        {repoData.pullRequests.map((pr) => (
                          <div key={pr.id} className="bg-indigo-500/10 p-3 rounded-lg border-l-2 border-indigo-500">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <a
                                href={pr.html_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-xs bg-indigo-500/20 px-2 py-1 rounded font-semibold hover:bg-indigo-500/30 transition-colors"
                              >
                                #{pr.number}
                              </a>
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                                  pr.state === "open" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                                }`}
                              >
                                {pr.state}
                              </span>
                              {pr.merged_at && (
                                <span className="bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full text-xs font-semibold uppercase">
                                  merged
                                </span>
                              )}
                              {pr.updated_at && (
                                <span className="text-white/50 text-xs ml-auto">{formatDate(pr.updated_at)}</span>
                              )}
                            </div>
                            {pr.title && <p className="m-0 text-sm text-white/90 font-medium">{pr.title}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activity.repositories.length === 0 && (
        <div className="text-center p-12 bg-indigo-500/5 rounded-lg border border-indigo-500/20">
          <p className="text-white/60 m-0">No activity found for this week.</p>
        </div>
      )}
    </div>
  )
}
