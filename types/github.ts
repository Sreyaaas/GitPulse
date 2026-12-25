export interface GitHubUser {
  login: string;
  name: string | null;
  type?: "User" | "Organization" | string;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  company: string | null;
  blog: string | null;
  twitter_username: string | null;
  followers: number;
  following: number;
  public_repos: number;
  public_gists: number;
  created_at: string;
  updated_at?: string;
  html_url: string;
  hireable: boolean | null;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name?: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count?: number;
  language: string | null;
  updated_at: string;
  pushed_at: string;
  created_at: string;
  html_url: string;
  homepage?: string | null;
  default_branch?: string;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  open_issues_count: number;
  size: number;
  license: {
    key: string;
    name: string;
    spdx_id: string;
  } | null;
}

export interface GitHubEvent {
  id: string;
  type: string;
  created_at: string;
  repo: {
    name: string;
    url: string;
  };
  payload: {
    action?: string;
    ref?: string | null;
    ref_type?: string;
    size?: number;
    commits?: Array<{
      message: string;
      sha: string;
    }>;
    pull_request?: {
      number?: number;
      title: string;
      html_url: string;
      merged?: boolean;
      state?: string;
    };
    issue?: {
      number?: number;
      title: string;
      html_url: string;
    };
    comment?: {
      body?: string;
      html_url?: string;
    };
    release?: {
      tag_name?: string;
      name?: string;
      html_url?: string;
    };
    forkee?: {
      full_name?: string;
      html_url?: string;
    };
  };
}

export interface GitHubProfilePayload {
  user: GitHubUser;
  repos: GitHubRepo[];
  events: GitHubEvent[];
  isPartialRepoSample: boolean;
  fetchedAt: string;
}

export type GitHubDataResult =
  | { ok: true; data: GitHubProfilePayload }
  | {
      ok: false;
      reason: "not_found" | "rate_limited" | "network_error" | "invalid_username";
      message: string;
      resetAt?: number;
    };

export interface LanguageStat {
  name: string;
  count: number;
  percentage: number;
  bytesKB: number;
  bytesPercentage: number;
  color: string;
}

export interface ScoreAxis {
  key: "activity" | "impact" | "originality" | "hygiene" | "community";
  label: string;
  score: number;
  max: number;
  detail: string;
}

export interface HygieneMetrics {
  descriptionCoverage: number;
  licenseCoverage: number;
  topicsCoverage: number;
  activeMaintenanceRatio: number;
  nonArchivedRatio: number;
  licensedReposCount: number;
  describedReposCount: number;
  taggedReposCount: number;
  activeReposCount: number;
  archivedReposCount: number;
  totalAuthoredCount: number;
}

export interface EventMixItem {
  label: string;
  key: string;
  count: number;
  percentage: number;
}

export interface ActiveRepoSummary {
  name: string;
  events: number;
  commits: number;
}

export interface ActivityRhythm {
  totalEventsAnalyzed: number;
  weekdayCounts: number[]; // 0 = Sun ... 6 = Sat
  hourCounts: number[]; // 0..23 UTC
  peakWeekday: string | null;
  peakHourUTC: number | null;
  eventMix: EventMixItem[];
  topActiveRepos: ActiveRepoSummary[];
  pushEventsCount: number;
  commitsCount: number;
  prsCount: number;
  issuesCount: number;
  reviewsCount: number;
  releasesCount: number;
  spanDays: number | null;
}

export interface LicenseStat {
  spdxId: string;
  count: number;
}

export interface DeveloperInsights {
  healthScore: number;
  grade: string;
  scoreAxes: ScoreAxis[];
  archetype: string;
  archetypeDescription: string;
  archetypeSignals: string[];
  rhythm: string;
  techStack: string[];
  allTopics: string[];
  achievements: string[];
  authenticStars: number;
  totalForksReceived: number;
  authoredReposCount: number;
  forkedReposCount: number;
  archivedReposCount: number;
  tenureYears: number;
  joinedYear: number;
  lastActiveDaysAgo: number | null;
  isActiveCoder: boolean;
  recentCommitsCount: number;
  recentPRsCount: number;
  licenses: string[];
  licenseStats: LicenseStat[];
  codebaseSizeMB: number;
  avgRepoSizeKB: number;
  primaryLanguages: string[];
  topRepoName: string | null;
  topRepoUrl: string | null;
  topRepoCloneUrl: string | null;
  followerRatio: number;
  hygiene: HygieneMetrics;
  activity: ActivityRhythm;
  recentEvents: GitHubEvent[];
}

export interface RepoDetails {
  fullName: string;
  name: string;
  owner: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  defaultBranch: string;
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  sizeKB: number;
  license: string | null;
  topics: string[];
  pushedAt: string;
  createdAt: string;
  archived: boolean;
  languages: Array<{ name: string; bytes: number; percentage: number; color: string }>;
  readmeExcerpt: string | null;
  readmeTruncated: boolean;
}

export type RepoDetailsResult =
  | { ok: true; data: RepoDetails }
  | {
      ok: false;
      reason: "not_found" | "rate_limited" | "invalid" | "network_error";
      message: string;
      resetAt?: number;
    };