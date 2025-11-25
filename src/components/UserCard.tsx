import React from "react";
import type { GitHubUser } from "../types/github";

interface UserCardProps {
  user: GitHubUser | { login: string; html_url: string; avatar_url?: string };
}

export const UserCard: React.FC<UserCardProps> = ({ user }) => {
  return (
    <div className="flex items-center gap-4 p-5 bg-indigo-500/10 rounded-lg mb-6 border border-indigo-500/20">
      <img
        src={user.avatar_url || "/placeholder.svg"}
        alt={user.login}
        className="w-14 h-14 rounded-full border-2 border-indigo-500/30"
      />
      <div>
        <h3 className="m-0 text-xl font-semibold">
          <a
            href={user.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white hover:text-indigo-400 transition-colors"
          >
            {user.login}
          </a>
        </h3>
        <p className="mt-1 mb-0 text-white/60 text-sm">@{user.login}</p>
      </div>
    </div>
  );
};
