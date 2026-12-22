import type { Commit, Day, Profile, Repo } from "./github";
import { hash } from "./hash";
import type { KitName, Song } from "./audio";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const fmtDay = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const fmtNum = (v: number) => v.toLocaleString("en-US");
export const plural = (v: number, one: string, many = one + "s") => `${fmtNum(v)} ${v === 1 ? one : many}`;
export const daysSince = (iso: string) => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 864e5));
export function ago(iso: string): string {
  const d = daysSince(iso);
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  if (d < 60) return `${d} days ago`;
  if (d < 730) return `${Math.round(d / 30.4)} months ago`;
  return `${Math.floor(d / 365)} years ago`;
}

export interface Stats {
  total: number;
  activeDays: number;
  byWeekday: number[];
  loudest: number;
  quietest: number;
  best: Day | null;
  current: number;
  longest: { length: number; from: string; to: string } | null;
  weekendShare: number;
  stars: number;
  forks: number;
  languages: { name: string; count: number; share: number }[];
}

export function analyze(p: Profile): Stats {
  const byWeekday = Array(7).fill(0) as number[];
  let total = 0;
  let activeDays = 0;
  let best: Day | null = null;
  let run = 0;
  let longest: Stats["longest"] = null;
  for (let i = 0; i < p.days.length; i++) {
    const d = p.days[i];
    byWeekday[new Date(d.date + "T00:00:00Z").getUTCDay()] += d.count;
    total += d.count;
    if (d.count === 0) {
      run = 0;
      continue;
    }
    activeDays++;
    run++;
    if (!best || d.count > best.count) best = d;
    if (!longest || run > longest.length) longest = { length: run, from: p.days[i - run + 1].date, to: d.date };
  }
  // Today may simply not have happened yet, so an empty last day does not end a streak.
  let i = p.days.length - 1;
  if (i >= 0 && p.days[i].count === 0) i--;
  let current = 0;
  while (i >= 0 && p.days[i].count > 0) {
    current++;
    i--;
  }
  const own = p.repos.filter((r) => !r.fork);
  const langs = new Map<string, number>();
  own.forEach((r) => r.language && langs.set(r.language, (langs.get(r.language) ?? 0) + 1));
  const langTotal = [...langs.values()].reduce((x, y) => x + y, 0);
  return {
    total,
    activeDays,
    byWeekday,
    loudest: byWeekday.indexOf(Math.max(...byWeekday)),
    quietest: byWeekday.indexOf(Math.min(...byWeekday)),
    best,
    current,
    longest,
    weekendShare: total ? (byWeekday[0] + byWeekday[6]) / total : 0,
    stars: own.reduce((s, r) => s + r.stars, 0),
    forks: own.reduce((s, r) => s + r.forks, 0),
    languages: [...langs].sort((x, y) => y[1] - x[1]).map(([name, count]) => ({ name, count, share: count / langTotal })),
  };
}

/** 7 rows (Sunday first) by ~53 weeks of 0-4. */
export function toGrid(days: Day[]): number[][] {
  const grid: number[][] = Array.from({ length: 7 }, () => []);
  if (!days.length) return grid;
  const lead = new Date(days[0].date + "T00:00:00Z").getUTCDay();
  const cols = Math.ceil((lead + days.length) / 7);
  grid.forEach((row) => row.push(...(Array(cols).fill(0) as number[])));
  days.forEach((d, i) => {
    grid[(i + lead) % 7][Math.floor((i + lead) / 7)] = d.level;
  });
  return grid;
}

const KIT_BY_LANG: Record<string, KitName> = {
  C: "arcade", "C++": "arcade", Assembly: "arcade", Zig: "arcade", "C#": "arcade", Lua: "arcade",
  Rust: "acid", Go: "acid", Shell: "acid", Nix: "acid", Java: "acid", Kotlin: "acid",
  Python: "disco", "Jupyter Notebook": "disco", Ruby: "disco", PHP: "disco", R: "disco",
};

export function toSong(p: Profile, s: Stats): Song {
  const lang = s.languages[0]?.name;
  return {
    grid: toGrid(p.days),
    // 96 BPM for a quiet year, up to 148 for someone active every single day.
    bpm: Math.round(96 + 52 * (p.days.length ? s.activeDays / p.days.length : 0)),
    root: 45 + (hash("key:" + p.login.toLowerCase()) % 8),
    kit: (lang && KIT_BY_LANG[lang]) || "bells",
  };
}

export interface Check {
  id: string;
  title: string;
  why: string;
  passed: boolean;
  fixes: { label: string; url: string }[];
}

const WEB = ["TypeScript", "JavaScript", "HTML", "Vue", "Svelte", "CSS", "Astro"];

export function soundcheck(p: Profile): Check[] {
  const self = p.login.toLowerCase();
  const own = p.repos.filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== self);
  const byHeat = [...own].sort((x, y) => y.stars - x.stars || (x.pushedAt < y.pushedAt ? 1 : -1));
  const readme = p.repos.some((r) => r.name.toLowerCase() === self);
  const repoFix = (list: Repo[], path = "") => list.slice(0, 5).map((r) => ({ label: r.name, url: r.url + path }));
  const top = byHeat.slice(0, 10);
  const noDesc = byHeat.filter((r) => !r.description);
  const noLicense = top.filter((r) => !r.license);
  const noTopics = top.filter((r) => !r.topics.length);
  const noDemo = byHeat.filter((r) => WEB.includes(r.language ?? "")).slice(0, 6).filter((r) => !r.homepage);
  const stale = own.filter((r) => r.stars === 0 && daysSince(r.pushedAt) > 730);
  const settings = "https://github.com/settings/profile";
  const checks: Check[] = [
    {
      id: "descriptions", passed: noDesc.length === 0,
      title: noDesc.length ? `Describe ${plural(noDesc.length, "repo")}` : "Every repo has a description",
      why: "It is the only line people see in search results and on your profile.",
      fixes: repoFix(noDesc),
    },
    {
      id: "readme", passed: readme || p.isOrg, title: readme || p.isOrg ? "Profile README is up" : "Make a profile README",
      why: "A repo named after you shows its README at the top of your profile.",
      fixes: [{ label: `Create ${p.login}/${p.login}`, url: `https://github.com/new?name=${p.login}` }],
    },
    {
      id: "bio", passed: !!p.bio, title: p.bio ? "Bio is written" : "Write a bio",
      why: "One sentence on what you build is enough.", fixes: [{ label: "Edit profile", url: settings }],
    },
    {
      id: "link", passed: !!p.blog, title: p.blog ? "Profile links to a website" : "Add a link to your profile",
      why: "Give people who like your code somewhere to go next.", fixes: [{ label: "Edit profile", url: settings }],
    },
    {
      id: "demo", passed: noDemo.length === 0,
      title: noDemo.length ? `Link a live demo on ${plural(noDemo.length, "web project")}` : "Web projects link to a demo",
      why: "People click a demo long before they clone anything.",
      fixes: repoFix(noDemo),
    },
    {
      id: "license", passed: noLicense.length === 0,
      title: noLicense.length ? `License ${plural(noLicense.length, "repo")}` : "Top repos are licensed",
      why: "Without a license, others have no clear permission to reuse the code.",
      fixes: repoFix(noLicense, "/community/license/new"),
    },
    {
      id: "topics", passed: noTopics.length === 0,
      title: noTopics.length ? `Tag ${plural(noTopics.length, "repo")} with topics` : "Top repos have topics",
      why: "Topics put a repo on GitHub's topic pages and in filtered search.",
      fixes: repoFix(noTopics),
    },
    {
      id: "stale", passed: stale.length === 0,
      title: stale.length ? `Archive ${plural(stale.length, "sleeping repo")}` : "No abandoned repos on show",
      why: "Two years without a push and no stars. Archiving keeps the code and clears the shelf.",
      fixes: repoFix(stale, "/settings"),
    },
  ];
  // "All clear" means nothing on an account with no repos to check.
  return own.length ? checks : checks.filter((c) => ["readme", "bio", "link"].includes(c.id));
}

const STOP = new Set("the and for with from into not use via when all its are you your this that was has have but out now off than then also only more".split(" "));
export function topWords(commits: Commit[]): { word: string; count: number }[] {
  const m = new Map<string, number>();
  for (const c of commits) {
    const words = new Set(c.message.toLowerCase().match(/[a-z][a-z']{2,}/g) ?? []);
    words.forEach((w) => !STOP.has(w) && m.set(w, (m.get(w) ?? 0) + 1));
  }
  return [...m].map(([word, count]) => ({ word, count })).filter((w) => w.count > 1).sort((x, y) => y.count - x.count).slice(0, 16);
}

export interface Standup {
  count: number;
  repos: { repo: string; items: Commit[] }[];
  markdown: string;
}
/** Groups recent commits by repo as Markdown, ready for a standup or a changelog. */
export function standup(commits: Commit[], days: number): Standup {
  const since = Date.now() - days * 864e5;
  const groups = new Map<string, Commit[]>();
  let count = 0;
  for (const c of commits) {
    if (Date.parse(c.date) < since || /^merge (branch|pull|remote)/i.test(c.message)) continue;
    const list = groups.get(c.repo) ?? [];
    groups.set(c.repo, list);
    if (list.some((x) => x.message === c.message)) continue;
    list.push(c);
    count++;
  }
  const repos = [...groups].map(([repo, items]) => ({ repo, items }));
  const markdown = repos.map((g) => `**${g.repo}**\n${g.items.map((c) => `- ${c.message}`).join("\n")}`).join("\n\n");
  return { count, repos, markdown };
}
