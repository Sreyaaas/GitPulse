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

function largestRemainderPercents(values: number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return values.map(() => 0);

  const exact = values.map((v) => (v / total) * 100);
  const floored = exact.map((e) => Math.floor(e));
  let remainder = 100 - floored.reduce((sum, f) => sum + f, 0);

  const order = exact
    .map((e, i) => ({ i, frac: e - floored[i] }))
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; k < order.length && remainder > 0; k++) {
    floored[order[k].i] += 1;
    remainder -= 1;
  }

  return floored;
}

export function calculateLanguages(
  repos: GitHubRepo[],
  sortBy: "count" | "size" = "count"
): LanguageStat[] {
  const authoredRepos = repos.filter((r) => !r.fork);
  if (authoredRepos.length === 0) return [];

  const buckets: Record<string, { count: number; bytesKB: number }> = {};

  for (const repo of authoredRepos) {
    if (!repo.language) continue;
    const size = Math.max(0, repo.size || 0);
    if (!buckets[repo.language]) {
      buckets[repo.language] = { count: 0, bytesKB: 0 };
    }
    buckets[repo.language].count += 1;
    buckets[repo.language].bytesKB += size;
  }

  const entries = Object.entries(buckets);
  if (entries.length === 0) return [];

  const countPcts = largestRemainderPercents(entries.map(([, d]) => d.count));
  const sizePcts = largestRemainderPercents(entries.map(([, d]) => d.bytesKB));

  return entries
    .map(([name, data], i) => ({
      name,
      count: data.count,
      percentage: countPcts[i] ?? 0,
      bytesKB: data.bytesKB,
      bytesPercentage: sizePcts[i] ?? 0,
      color: getLanguageColor(name),
    }))
    .sort((a, b) =>
      sortBy === "size" ? b.bytesKB - a.bytesKB : b.count - a.count
    )
    .slice(0, 8);
}