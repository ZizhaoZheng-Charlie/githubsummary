export const parseUsername = (input: string): string | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Extract username from GitHub URL
  // Matches: https://github.com/username or github.com/username
  const urlMatch = trimmed.match(/github\.com[/:]([^/\s?]+)/i);
  if (urlMatch) {
    return urlMatch[1];
  }

  // If it's just a username, return it
  if (/^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?$/.test(trimmed)) {
    return trimmed;
  }

  return null;
};

export const parseRepoFilters = (filterString: string): string[] => {
  return filterString
    .split(/\n/)
    .map((term) => {
      const trimmed = term.trim();
      if (!trimmed) return null;

      // Extract repo name from GitHub URL
      const urlMatch = trimmed.match(/github\.com[/:]([^/]+)\/([^/\s]+)/i);
      if (urlMatch) {
        return `${urlMatch[1]}/${urlMatch[2]}`;
      }

      // Remove trailing .git if present
      if (trimmed.endsWith(".git")) {
        return trimmed.slice(0, -4);
      }

      return trimmed;
    })
    .filter((term): term is string => term !== null && term.length > 0);
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};
