import React, { useState, useRef } from "react";

interface RepoSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  isTextarea?: boolean;
  showToggle?: boolean;
  className?: string;
  onClear?: () => void;
}

export const RepoSearch: React.FC<RepoSearchProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = "Include only these repos by name or URL (optional)...",
  isTextarea = false,
  showToggle = false,
  className = "",
  onClear,
}) => {
  const [enterSubmits, setEnterSubmits] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>
  ) => {
    if (isTextarea && showToggle) {
      if (enterSubmits) {
        // Enter submits, Ctrl+Enter creates new line
        if (e.key === "Enter") {
          if (e.ctrlKey || e.metaKey) {
            // Ctrl+Enter: manually insert newline at cursor position
            e.preventDefault();
            const textarea = textareaRef.current;
            if (textarea) {
              const start = textarea.selectionStart;
              const end = textarea.selectionEnd;
              const newValue =
                value.substring(0, start) + "\n" + value.substring(end);
              onChange(newValue);
              // Set cursor position after the newline
              setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = start + 1;
                textarea.focus();
              }, 0);
            }
          } else {
            // Enter: prevent default and submit
            e.preventDefault();
            onSubmit();
          }
        }
      } else {
        // Ctrl+Enter submits, Enter creates new line (default)
        if (e.key === "Enter") {
          if (e.ctrlKey || e.metaKey) {
            // Ctrl+Enter: prevent default and submit
            e.preventDefault();
            onSubmit();
          } else {
            // Enter: allow default behavior (new line)
            return;
          }
        }
      }
    } else {
      // Single line input - Enter submits
      if (e.key === "Enter") {
        e.preventDefault();
        onSubmit();
      }
    }
  };

  return (
    <div className={`relative ${className}`}>
      {isTextarea && showToggle && (
        <div className="flex items-center gap-2 mb-2">
          <label className="flex items-center gap-2 text-xs text-white/70 cursor-pointer hover:text-white/90 transition-colors">
            <button
              type="button"
              onClick={() => setEnterSubmits(!enterSubmits)}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                enterSubmits ? "bg-indigo-600" : "bg-indigo-500/20"
              }`}
              role="switch"
              aria-checked={enterSubmits}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  enterSubmits ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </button>
            <span className="select-none">
              {enterSubmits ? (
                <>
                  <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">
                    Enter
                  </kbd>{" "}
                  submits,{" "}
                  <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">
                    Ctrl+Enter
                  </kbd>{" "}
                  new line
                </>
              ) : (
                <>
                  <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">
                    Ctrl+Enter
                  </kbd>{" "}
                  submits,{" "}
                  <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">
                    Enter
                  </kbd>{" "}
                  new line
                </>
              )}
            </span>
          </label>
        </div>
      )}
      {isTextarea ? (
        <textarea
          ref={textareaRef}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full sm:w-64 h-24 px-4 py-2 pr-10 border border-indigo-500/30 bg-indigo-500/10 text-white rounded-lg text-sm transition-all duration-200 focus:outline-none focus:bg-indigo-500/15 focus:border-indigo-500/50 placeholder:text-white/50 resize-none overflow-y-auto"
        />
      ) : (
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full px-4 py-2.5 pr-10 border-2 border-indigo-500/30 bg-indigo-500/10 text-white rounded-lg text-sm transition-all duration-200 focus:outline-none focus:bg-indigo-500/15 focus:border-indigo-500/50 placeholder:text-white/50"
        />
      )}
      {value && (
        <button
          className={`absolute text-white/70 hover:text-white/90 transition-colors ${
            isTextarea ? "right-3 top-3" : "right-3 top-1/2 -translate-y-1/2"
          }`}
          onClick={() => {
            onChange("");
            if (onClear) {
              onClear();
            }
          }}
          title="Clear filter"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </div>
  );
};
