import { GitHubRepo, LanguageStat } from "@/types/github";

export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#d4b106",
  Python: "#3572A5",
  Rust: "#b7410e",
  Go: "#0087a8",
  "C++": "#d1416d",
  C: "#555555",
  "C#": "#178600",
  Java: "#9a6324",
  Kotlin: "#7f52ff",
  Swift: "#d94f30",
  Dart: "#008a84",
  Ruby: "#8c1d24",
  PHP: "#4F5D95",
  HTML: "#c84b31",
  CSS: "#563d7c",
  SCSS: "#b5537c",
  Vue: "#2f8f63",
  Svelte: "#d93b00",
  Astro: "#b53e1f",
  Shell: "#5a8f29",
  Dockerfile: "#24668e",
  HCL: "#5f52b0",
  Solidity: "#7d5540",
  Elixir: "#5c436b",
  Haskell: "#5e5086",
  Lua: "#2c2d72",
  R: "#1f6fb2",
  Julia: "#7f4d9e",
  Scala: "#a8241d",
  Zig: "#b87616",
  Nix: "#4e6d9e",
  SQL: "#a06d2c",
  "Jupyter Notebook": "#b8550b",
  MDX: "#2c5f8a",
  Markdown: "#4c566a",
};

export function getLanguageColor(name: string): string {
  return LANGUAGE_COLORS[name] || "#6b7280";
}

export function calculateLanguages(
  repos: GitHubRepo[],
  sortBy: "count" | "size" = "count"
): LanguageStat[] {
  const authoredRepos = repos.filter((r) => !r.fork);
  const targetRepos = authoredRepos.length > 0 ? authoredRepos : repos;

  const buckets: Record<string, { count: number; bytesKB: number }> = {};
  let totalCount = 0;
  let totalBytes = 0;

  for (const repo of targetRepos) {
    if (!repo.language) continue;
    const size = Math.max(1, repo.size || 0);
    if (!buckets[repo.language]) {
      buckets[repo.language] = { count: 0, bytesKB: 0 };
    }
    buckets[repo.language].count += 1;
    buckets[repo.language].bytesKB += size;
    totalCount += 1;
    totalBytes += size;
  }

  if (totalCount === 0) return [];

  return Object.entries(buckets)
    .map(([name, data]) => ({
      name,
      count: data.count,
      percentage: Math.max(1, Math.round((data.count / totalCount) * 100)),
      bytesKB: data.bytesKB,
      bytesPercentage: totalBytes > 0 ? Math.max(1, Math.round((data.bytesKB / totalBytes) * 100)) : 0,
      color: getLanguageColor(name),
    }))
    .sort((a, b) =>
      sortBy === "size" ? b.bytesKB - a.bytesKB : b.count - a.count
    )
    .slice(0, 8);
}