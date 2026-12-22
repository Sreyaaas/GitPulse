import { gh, toRepo, type Repo } from "./github";

export const CRATE_LANGS = ["TypeScript", "Python", "Rust", "Go", "JavaScript", "C++", "Swift", "Kotlin"];
export const SPANS = [
  { days: 7, label: "This week" },
  { days: 30, label: "This month" },
  { days: 365, label: "This year" },
];

/** Null means GitHub refused; an empty array means nothing matched. */
export async function loadCrate(lang: string, days: number): Promise<Repo[] | null> {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = `created:>${since} stars:>10${lang ? ` language:"${lang}"` : ""}`;
  try {
    const r = await gh(`/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=40`, 3600);
    if (!r.ok) return null;
    return ((await r.json()).items as unknown[]).map(toRepo);
  } catch {
    return null;
  }
}
