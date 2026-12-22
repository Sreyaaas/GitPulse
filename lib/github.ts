/**
 * GitHub data layer. Runs on the server first; the same functions run in the
 * visitor's browser when the server's shared rate limit is used up.
 */
export interface Repo {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  issues: number;
  license: string | null;
  fork: boolean;
  archived: boolean;
  createdAt: string;
  pushedAt: string;
}
export interface Commit {
  sha: string;
  repo: string;
  url: string;
  message: string;
  date: string;
}
export interface Day {
  date: string;
  level: number;
  count: number;
}
export interface Profile {
  login: string;
  name: string;
  isOrg: boolean;
  avatar: string;
  bio: string | null;
  location: string | null;
  blog: string | null;
  followers: number;
  publicRepos: number;
  createdAt: string;
  repos: Repo[];
  commits: Commit[];
  totalCommits: number;
  /** Oldest first. */
  days: Day[];
  /** False when the calendar was unavailable and days were rebuilt from commits and pushes. */
  calendar: boolean;
}
export type LoadResult =
  | { ok: true; profile: Profile }
  | { ok: false; reason: "not_found" | "rate_limited" | "invalid" | "network"; resetAt?: number };

const API = "https://api.github.com";
const isServer = typeof window === "undefined";

export function cleanName(raw: string): string {
  return raw
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0];
}
export const isValidName = (s: string) => /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(s);

export function gh(path: string, revalidate = 900): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (isServer) {
    headers["User-Agent"] = "GitPulse";
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return fetch(API + path, { headers, ...(isServer ? { next: { revalidate } } : {}) } as RequestInit);
}

export const isLimited = (r: Response) =>
  r.status === 429 || (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0");

/** Profile links are user input: only http(s) may ever reach an href. */
export function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = /^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toRepo(r: any): Repo {
  return {
    name: r.name,
    fullName: r.full_name,
    url: r.html_url,
    description: r.description || null,
    homepage: safeUrl(r.homepage),
    language: r.language || null,
    topics: r.topics || [],
    stars: r.stargazers_count || 0,
    forks: r.forks_count || 0,
    issues: r.open_issues_count || 0,
    license: r.license?.spdx_id ?? null,
    fork: !!r.fork,
    archived: !!r.archived,
    createdAt: r.created_at,
    pushedAt: r.pushed_at || r.created_at,
  };
}

export function parseCalendar(html: string): Day[] {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([\d,]+|No) contribution/g))
    counts.set(m[1], m[2] === "No" ? 0 : Number(m[2].replace(/,/g, "")));
  const days: Day[] = [];
  for (const m of html.matchAll(/<td[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = /data-date="([\d-]+)"/.exec(m[0])?.[1];
    const level = Number(/data-level="(\d)"/.exec(m[0])?.[1] ?? 0);
    const id = /\bid="([^"]+)"/.exec(m[0])?.[1] ?? "";
    if (date) days.push({ date, level, count: counts.get(id) ?? level });
  }
  return days.sort((x, y) => (x.date < y.date ? -1 : 1));
}

/** The last twelve months, or one calendar year. */
export async function loadCalendar(login: string, year?: number): Promise<Day[]> {
  const u = encodeURIComponent(login);
  try {
    if (!isServer) {
      const r = await fetch(`/api/contributions/${u}${year ? `?year=${year}` : ""}`);
      return r.ok ? await r.json() : [];
    }
    const r = await fetch(`https://github.com/users/${u}/contributions${year ? `?from=${year}-01-01&to=${year}-12-31` : ""}`, {
      headers: { "X-Requested-With": "XMLHttpRequest", "User-Agent": "GitPulse", "Accept-Language": "en" },
      next: { revalidate: 1800 },
    } as RequestInit);
    if (!r.ok) return [];
    // The current year comes back complete, including days that have not happened.
    const today = new Date().toISOString().slice(0, 10);
    return parseCalendar(await r.text()).filter((d) => !year || d.date <= today);
  } catch {
    return [];
  }
}

function rebuildDays(dates: string[]): Day[] {
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(d.slice(0, 10), (counts.get(d.slice(0, 10)) ?? 0) + 1);
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const cur = new Date(end);
  cur.setUTCDate(cur.getUTCDate() - 364);
  cur.setUTCDate(cur.getUTCDate() - cur.getUTCDay());
  const out: Day[] = [];
  while (cur <= end) {
    const date = cur.toISOString().slice(0, 10);
    const count = counts.get(date) ?? 0;
    out.push({ date, count, level: count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 8 ? 3 : 4 });
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

export async function loadProfile(raw: string): Promise<LoadResult> {
  const login = cleanName(raw);
  if (!isValidName(login)) return { ok: false, reason: "invalid" };
  const u = encodeURIComponent(login);
  try {
    const [userRes, repoRes, commitRes, days] = await Promise.all([
      gh(`/users/${u}`),
      gh(`/users/${u}/repos?sort=pushed&per_page=100`),
      gh(`/search/commits?q=author:${u}&sort=author-date&order=desc&per_page=100`).catch(() => null),
      loadCalendar(login),
    ]);
    for (const r of [userRes, repoRes])
      if (isLimited(r)) return { ok: false, reason: "rate_limited", resetAt: Number(r.headers.get("x-ratelimit-reset")) * 1000 };
    if (userRes.status === 404) return { ok: false, reason: "not_found" };
    if (!userRes.ok || !repoRes.ok) return { ok: false, reason: "network" };

    const user: any = await userRes.json();
    const repos = ((await repoRes.json()) as any[]).map(toRepo);
    let commits: Commit[] = [];
    let totalCommits = 0;
    if (commitRes?.ok) {
      const body: any = await commitRes.json();
      totalCommits = body.total_count ?? 0;
      // Commit payloads carry author emails. Copy only what the page shows.
      commits = (body.items ?? []).map((c: any) => ({
        sha: c.sha,
        repo: c.repository.full_name,
        url: c.html_url,
        message: String(c.commit.message).split("\n")[0].slice(0, 200),
        date: c.commit.author.date,
      }));
    }
    const calendar = days.length > 300;
    const marks = [...commits.map((c) => c.date), ...repos.filter((r) => !r.fork).flatMap((r) => [r.pushedAt, r.createdAt])];
    return {
      ok: true,
      profile: {
        login: user.login,
        name: user.name || user.login,
        isOrg: user.type === "Organization",
        avatar: user.avatar_url,
        bio: user.bio || user.description || null,
        location: user.location || null,
        blog: safeUrl(user.blog),
        followers: user.followers || 0,
        publicRepos: user.public_repos || 0,
        createdAt: user.created_at,
        repos,
        commits,
        totalCommits,
        days: calendar ? days : rebuildDays(marks),
        calendar,
      },
    };
  } catch {
    return { ok: false, reason: "network" };
  }
}
