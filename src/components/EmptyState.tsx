import React from "react";

interface EmptyStateProps {
  onFetch: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onFetch }) => {
  return (
    <div className="github-summary mt-8 max-w-4xl mx-auto px-4">
      <p className="text-white/70 mb-4">No activity found for this week.</p>
      <button
        onClick={onFetch}
        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200"
      >
        Fetch Again
      </button>
    </div>
  );
};
