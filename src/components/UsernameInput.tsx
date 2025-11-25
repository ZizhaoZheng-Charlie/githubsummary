import React from "react";

interface UsernameInputProps {
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
}

export const UsernameInput: React.FC<UsernameInputProps> = ({
  value,
  onChange,
  onEnter,
}) => {
  return (
    <div className="w-full max-w-md">
      <label className="block text-sm font-medium text-white/80 mb-2">
        GitHub Username or URL
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onEnter();
          }
        }}
        placeholder="username or https://github.com/username"
        className="w-full px-4 py-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-lg text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      />
      <p className="mt-1 text-xs text-white/50">
        Examples: ZizhaoZheng-Charlie or https://github.com/ZizhaoZheng-Charlie
      </p>
    </div>
  );
};
