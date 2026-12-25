import {
  GitHubUser,
  GitHubRepo,
  GitHubEvent,
  GitHubDataResult,
  RepoDetails,
  RepoDetailsResult,
} from "@/types/github";
import { getLanguageColor } from "./language";
import { cleanUsername, isValidGitHubUsername } from "./utils";

const GITHUB_API_URL = "https://api.github.com";

// In-memory TTL cache + in-flight request deduplication so /pulse/[u],
// /api/card/[u], /api/badge/[u], and /compare share responses instead of
// burning GitHub's 60 req/hr unauthenticated quota.
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 min
const ERROR_TTL_MS = 60 * 1000; // 1 min for transient / rate-limit errors
const MAX_CACHE_ENTRIES = 120;

const globalCache = globalThis as unknown as {
  __gitpulseProfileCache?: Map<string, CacheEntry<GitHubDataResult>>;
  __gitpulseProfileInFlight?: Map<string, Promise<GitHubDataResult>>;
  __gitpulseRepoCache?: Map<string, CacheEntry<RepoDetailsResult>>;
  __gitpulseRepoInFlight?: Map<string, Promise<RepoDetailsResult>>;
};

const profileCache = (globalCache.__gitpulseProfileCache ??= new Map());
const profileInFlight = (globalCache.__gitpulseProfileInFlight ??= new Map());
const repoCache = (globalCache.__gitpulseRepoCache ??= new Map());
const repoInFlight = (globalCache.__gitpulseRepoInFlight ??= new Map());

function setBounded<T>(map: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number) {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) map.delete(oldestKey);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function buildHeaders(): HeadersInit {
  const headers: HeadersInit = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "GitPulse-App/2.0",
  };

  if (process.env.GITHUB_TOKEN) {
    headers["Authorization"] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return headers;
}

function parseResetHeader(res: Response): number | undefined {
  const retryAfter = res.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Date.now() + seconds * 1000;
    }
    const asDate = Date.parse(retryAfter);
    if (Number.isFinite(asDate)) return asDate;
  }

  const raw = res.headers.get("x-ratelimit-reset");
  if (!raw) return undefined;
  const epochSeconds = Number(raw);
  return Number.isFinite(epochSeconds) ? epochSeconds * 1000 : undefined;
}

function isRateLimited(res: Response): boolean {
  if (res.status === 429) return true;
  if (res.status === 403) {
    if (res.headers.get("x-ratelimit-remaining") === "0") return true;
    if (res.headers.has("retry-after")) return true;
  }
  return false;
}

function mergeRepos(primary: GitHubRepo[], secondary: GitHubRepo[]): GitHubRepo[] {
  const seen = new Set<number>();
  const merged: GitHubRepo[] = [];
  for (const repo of [...primary, ...secondary]) {
    if (!seen.has(repo.id)) {
      seen.add(repo.id);
      merged.push(repo);
    }
  }
  return merged;
}

function computeRoundedPercentages(values: number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return values.map(() => 0);

  const exact = values.map((v) => (v / total) * 100);
  const floored = exact.map((e) => Math.floor(e));
  let remainder = 100 - floored.reduce((sum, f) => sum + f, 0);

  const indices = exact
    .map((e, i) => ({ i, frac: e - floored[i] }))
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; k < indices.length && remainder > 0; k++) {
    floored[indices[k].i] += 1;
    remainder -= 1;
  }

  return floored;
}

async function fetchGitHubProfileUncached(username: string): Promise<GitHubDataResult> {
  const encoded = encodeURIComponent(username);
  const headers = buildHeaders();

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(`${GITHUB_API_URL}/users/${encoded}`, {
        headers,
        next: { revalidate: 1800 },
      }),
      fetch(`${GITHUB_API_URL}/users/${encoded}/repos?sort=pushed&per_page=100&page=1`, {
        headers,
        next: { revalidate: 1800 },
      }),
      fetch(`${GITHUB_API_URL}/users/${encoded}/events/public?per_page=100`, {
        headers,
        next: { revalidate: 300 },
      }),
    ]);

    const rateLimitedRes = [userRes, reposRes, eventsRes].find(isRateLimited);
    if (rateLimitedRes) {
      return {
        ok: false,
        reason: "rate_limited",
        message: "GitHub API rate limit reached for this server IP.",
        resetAt: parseResetHeader(rateLimitedRes),
      };
    }

    if (userRes.status === 404) {
      return {
        ok: false,
        reason: "not_found",
        message: `No GitHub user or organization found for @${username}.`,
      };
    }

    if (!userRes.ok) {
      return {
        ok: false,
        reason: "network_error",
        message: `GitHub API responded with status ${userRes.status}.`,
      };
    }

    // Do not cache an empty repo list as a healthy 10-minute profile when /repos failed.
    if (!reposRes.ok) {
      return {
        ok: false,
        reason: "network_error",
        message: `Failed to fetch repositories for @${username} (HTTP ${reposRes.status}).`,
      };
    }

    const user: GitHubUser = await userRes.json();
    const firstPageRepos: GitHubRepo[] = await reposRes.json();
    const eventsPartialFailure = !eventsRes.ok && eventsRes.status !== 404;
    const eventsRaw = eventsRes.ok ? await eventsRes.json() : [];
    const events: GitHubEvent[] = Array.isArray(eventsRaw) ? eventsRaw : [];

    let repos = Array.isArray(firstPageRepos) ? firstPageRepos : [];

    if (user.public_repos > 100) {
      try {
        const page2Res = await fetch(
          `${GITHUB_API_URL}/users/${encoded}/repos?sort=pushed&per_page=100&page=2`,
          {
            headers,
            next: { revalidate: 1800 },
          }
        );
        if (page2Res.ok) {
          const page2Repos: GitHubRepo[] = await page2Res.json();
          if (Array.isArray(page2Repos)) {
            repos = mergeRepos(repos, page2Repos);
          }
        }
      } catch {
        // Non-fatal: keep first 100 repos
      }
    }

    const result: GitHubDataResult = {
      ok: true,
      data: {
        user,
        repos,
        events,
        isPartialRepoSample: user.public_repos > repos.length,
        fetchedAt: new Date().toISOString(),
      },
    };

    // Short TTL if events fetch transiently failed so next request retries events.
    if (eventsPartialFailure) {
      return Object.assign(result, { __shortTtl: true });
    }

    return result;
  } catch (error) {
    console.error("Network or GitHub API failure:", error);
    return {
      ok: false,
      reason: "network_error",
      message: "Could not reach GitHub. Please check your connection and try again.",
    };
  }
}

export async function getGitHubData(rawUsername: string): Promise<GitHubDataResult> {
  const username = cleanUsername(rawUsername);
  if (!isValidGitHubUsername(username)) {
    return {
      ok: false,
      reason: "invalid_username",
      message: `"${rawUsername}" is not a valid GitHub username.`,
    };
  }

  const key = username.toLowerCase();
  const cached = profileCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const existingPromise = profileInFlight.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = fetchGitHubProfileUncached(username)
    .then((rawResult) => {
      const hasShortTtl = "__shortTtl" in rawResult;
      const result: GitHubDataResult = rawResult;
      const ttl = result.ok && !hasShortTtl ? CACHE_TTL_MS : ERROR_TTL_MS;
      if (hasShortTtl) {
        delete (rawResult as { __shortTtl?: boolean }).__shortTtl;
      }
      setBounded(profileCache, key, result, ttl);
      return result;
    })
    .finally(() => {
      profileInFlight.delete(key);
    });

  profileInFlight.set(key, promise);
  return promise;
}

async function fetchRepoDetailsUncached(
  cleanOwner: string,
  cleanRepo: string
): Promise<{ result: RepoDetailsResult; ttl: number }> {
  const headers = buildHeaders();
  const baseUrl = `${GITHUB_API_URL}/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}`;

  try {
    const [repoRes, langsRes, readmeRes] = await Promise.all([
      fetch(baseUrl, { headers, next: { revalidate: 1800 } }),
      fetch(`${baseUrl}/languages`, { headers, next: { revalidate: 1800 } }),
      fetch(`${baseUrl}/readme`, {
        headers: { ...headers, Accept: "application/vnd.github.raw+json" },
        next: { revalidate: 1800 },
      }),
    ]);

    const rateLimitedRes = [repoRes, langsRes, readmeRes].find(isRateLimited);
    if (rateLimitedRes) {
      return {
        result: {
          ok: false,
          reason: "rate_limited",
          message: "GitHub API rate limit reached for this server IP.",
          resetAt: parseResetHeader(rateLimitedRes),
        },
        ttl: ERROR_TTL_MS,
      };
    }

    if (repoRes.status === 404) {
      return {
        result: {
          ok: false,
          reason: "not_found",
          message: `Repository ${cleanOwner}/${cleanRepo} was not found or is private.`,
        },
        ttl: ERROR_TTL_MS,
      };
    }

    if (!repoRes.ok) {
      return {
        result: {
          ok: false,
          reason: "network_error",
          message: `GitHub API responded with status ${repoRes.status}.`,
        },
        ttl: ERROR_TTL_MS,
      };
    }

    const repoData: GitHubRepo = await repoRes.json();

    let languages: RepoDetails["languages"] = [];
    if (langsRes.ok) {
      const langMap: Record<string, number> = await langsRes.json();
      const sorted = Object.entries(langMap)
        .filter(([, bytes]) => Number.isFinite(bytes) && bytes > 0)
        .sort((a, b) => b[1] - a[1]);
      const percentages = computeRoundedPercentages(sorted.map(([, bytes]) => bytes));
      languages = sorted
        .map(([name, bytes], i) => ({
          name,
          bytes,
          percentage: percentages[i] ?? 0,
          color: getLanguageColor(name),
        }))
        .slice(0, 6);
    }

    let readmeExcerpt: string | null = null;
    let readmeTruncated = false;
    if (readmeRes.ok) {
      const text = await readmeRes.text();
      const maxChars = 3200;
      if (text.length > maxChars) {
        readmeExcerpt = text.slice(0, maxChars);
        readmeTruncated = true;
      } else {
        readmeExcerpt = text;
      }
    }

    const details: RepoDetails = {
      fullName: repoData.full_name || `${cleanOwner}/${cleanRepo}`,
      name: repoData.name,
      owner: cleanOwner,
      description: repoData.description,
      htmlUrl: repoData.html_url,
      homepage: repoData.homepage || null,
      defaultBranch: repoData.default_branch || "main",
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      watchers: repoData.watchers_count ?? repoData.stargazers_count,
      openIssues: repoData.open_issues_count,
      sizeKB: repoData.size,
      license:
        repoData.license?.spdx_id && repoData.license.spdx_id !== "NOASSERTION"
          ? repoData.license.spdx_id
          : null,
      topics: repoData.topics || [],
      pushedAt: repoData.pushed_at,
      createdAt: repoData.created_at,
      archived: repoData.archived,
      languages,
      readmeExcerpt,
      readmeTruncated,
    };

    const partialFailure = !langsRes.ok || (!readmeRes.ok && readmeRes.status !== 404);
    return {
      result: { ok: true, data: details },
      ttl: partialFailure ? ERROR_TTL_MS : CACHE_TTL_MS,
    };
  } catch (error) {
    console.error("Failed to fetch repo details:", error);
    return {
      result: {
        ok: false,
        reason: "network_error",
        message: "Could not reach GitHub for repository details.",
      },
      ttl: ERROR_TTL_MS,
    };
  }
}

export async function getRepoReadmeAndDetails(
  owner: string,
  repo: string
): Promise<RepoDetailsResult> {
  const cleanOwner = cleanUsername(owner);
  const cleanRepo = repo.trim().replace(/[^a-zA-Z0-9._-]/g, "");
  if (!isValidGitHubUsername(cleanOwner) || !cleanRepo) {
    return {
      ok: false,
      reason: "invalid",
      message: "Invalid repository owner or name.",
    };
  }

  const cacheKey = `${cleanOwner.toLowerCase()}/${cleanRepo.toLowerCase()}`;
  const cached = repoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const existing = repoInFlight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = fetchRepoDetailsUncached(cleanOwner, cleanRepo)
    .then(({ result, ttl }) => {
      setBounded(repoCache, cacheKey, result, ttl);
      return result;
    })
    .finally(() => {
      repoInFlight.delete(cacheKey);
    });

  repoInFlight.set(cacheKey, promise);
  return promise;
}