export interface RecentProfileEntry {
  login: string;
  name?: string | null;
  avatarUrl?: string;
  score?: number;
  grade?: string;
  archetype?: string;
  visitedAt: number;
}

const STORAGE_KEY = "gitpulse:recent-profiles:v1";
const MAX_ITEMS = 6;

export function getRecentProfiles(): RecentProfileEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.login === "string")
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveRecentProfile(entry: Omit<RecentProfileEntry, "visitedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentProfiles().filter(
      (item) => item.login.toLowerCase() !== entry.login.toLowerCase()
    );
    const next: RecentProfileEntry[] = [
      { ...entry, login: entry.login, visitedAt: Date.now() },
      ...existing,
    ].slice(0, MAX_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearRecentProfiles(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
