import {
  GitHubUser,
  GitHubRepo,
  GitHubEvent,
  GitHubDataResult,
  RepoDetails,
} from "@/types/github";
import { getLanguageColor } from "./language";
import { cleanUsername, isValidGitHubUsername } from "./utils";

const GITHUB_API_URL = "https://api.github.com";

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
  const raw = res.headers.get("x-ratelimit-reset");
  if (!raw) return undefined;
  const epochSeconds = Number(raw);
  return Number.isFinite(epochSeconds) ? epochSeconds * 1000 : undefined;
}

function isRateLimited(res: Response): boolean {
  if (res.status === 429) return true;
  if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") {
    return true;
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

export async function getGitHubData(rawUsername: string): Promise<GitHubDataResult> {
  const username = cleanUsername(rawUsername);
  if (!isValidGitHubUsername(username)) {
    return {
      ok: false,
      reason: "invalid_username",
      message: `"${rawUsername}" is not a valid GitHub username.`,
    };
  }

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

    if (isRateLimited(userRes)) {
      return {
        ok: false,
        reason: "rate_limited",
        message: "GitHub API rate limit reached for this server IP.",
        resetAt: parseResetHeader(userRes),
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

    const user: GitHubUser = await userRes.json();
    const firstPageRepos: GitHubRepo[] = reposRes.ok ? await reposRes.json() : [];
    const eventsRaw = eventsRes.ok ? await eventsRes.json() : [];
    const events: GitHubEvent[] = Array.isArray(eventsRaw) ? eventsRaw : [];

    let repos = Array.isArray(firstPageRepos) ? firstPageRepos : [];

    // Fetch a second page for prolific builders so flagship repos aren't silently missed.
    if (user.public_repos > 100 && !isRateLimited(reposRes)) {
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

    return {
      ok: true,
      data: {
        user,
        repos,
        events,
        isPartialRepoSample: user.public_repos > repos.length,
        fetchedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error("Network or GitHub API failure:", error);
    return {
      ok: false,
      reason: "network_error",
      message: "Could not reach GitHub. Please check your connection and try again.",
    };
  }
}

export async function getRepoReadmeAndDetails(
  owner: string,
  repo: string
): Promise<RepoDetails | null> {
  const cleanOwner = cleanUsername(owner);
  const cleanRepo = repo.trim().replace(/[^a-zA-Z0-9._-]/g, "");
  if (!isValidGitHubUsername(cleanOwner) || !cleanRepo) {
    return null;
  }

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

    if (!repoRes.ok) return null;
    const repoData: GitHubRepo = await repoRes.json();

    let languages: RepoDetails["languages"] = [];
    if (langsRes.ok) {
      const langMap: Record<string, number> = await langsRes.json();
      const totalBytes = Object.values(langMap).reduce((sum, n) => sum + n, 0);
      languages = Object.entries(langMap)
        .map(([name, bytes]) => ({
          name,
          bytes,
          percentage: totalBytes > 0 ? Math.max(1, Math.round((bytes / totalBytes) * 100)) : 0,
          color: getLanguageColor(name),
        }))
        .sort((a, b) => b.bytes - a.bytes)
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

    return {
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
      license: repoData.license?.spdx_id && repoData.license.spdx_id !== "NOASSERTION"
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
  } catch (error) {
    console.error("Failed to fetch repo details:", error);
    return null;
  }
}