import React from "react";

interface ErrorStateProps {
  error: string;
  onGoBack: () => void;
  onRetry: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  error,
  onGoBack,
  onRetry,
}) => {
  return (
    <div className="github-summary mt-8 max-w-4xl mx-auto px-4">
      <div className="p-4 bg-red-500/10 rounded-lg border-l-4 border-red-500 mb-4">
        <p className="text-red-400 m-0">Error: {error}</p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onGoBack}
          className="px-6 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-white border border-indigo-500/30 rounded-lg text-sm font-medium transition-all duration-200"
        >
          Go Back
        </button>
        <button
          onClick={onRetry}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-all duration-200"
        >
          Try Again
        </button>
      </div>
    </div>
  );
};
