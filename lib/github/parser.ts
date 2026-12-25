import {
  GitHubRepo,
  GitHubUser,
  GitHubEvent,
  DeveloperInsights,
  ScoreAxis,
  HygieneMetrics,
  ActivityRhythm,
  LicenseStat,
} from "@/types/github";

import { getValidTimestamp } from "./utils";

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function scoreRepoImpact(repo: GitHubRepo): number {
  const stars = repo.stargazers_count || 0;
  const forks = repo.forks_count || 0;
  const pushedTs = getValidTimestamp(repo.pushed_at);
  const daysSincePush = pushedTs
    ? Math.max(0, (Date.now() - pushedTs) / (24 * 60 * 60 * 1000))
    : 365;

  const recencyBoost =
    daysSincePush <= 14
      ? 25
      : daysSincePush <= 45
      ? 18
      : daysSincePush <= 120
      ? 10
      : daysSincePush <= 365
      ? 4
      : 0;

  const hygieneBonus =
    (repo.description ? 6 : 0) +
    (repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? 6 : 0) +
    (repo.topics && repo.topics.length > 0 ? Math.min(8, repo.topics.length * 2) : 0);

  const forkPenalty = repo.fork ? 0.25 : 1;
  const archivedPenalty = repo.archived ? 0.55 : 1;

  const raw = Math.log10(1 + stars) * 35 + Math.log10(1 + forks * 2) * 18 + recencyBoost + hygieneBonus;
  return Math.round(raw * forkPenalty * archivedPenalty * 10) / 10;
}

export function gradeFromScore(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 82) return "A";
  if (score >= 75) return "A-";
  if (score >= 68) return "B+";
  if (score >= 60) return "B";
  if (score >= 52) return "B-";
  if (score >= 42) return "C";
  return "D";
}

function analyzeActivity(events: GitHubEvent[]): ActivityRhythm {
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const hourCounts = Array.from({ length: 24 }, () => 0);

  let pushEventsCount = 0;
  let commitsCount = 0;
  let prsCount = 0;
  let issuesCount = 0;
  let reviewsCount = 0;
  let releasesCount = 0;
  let otherCount = 0;

  const repoMap = new Map<string, { events: number; commits: number }>();
  let minTs = Infinity;
  let maxTs = -Infinity;

  for (const event of events) {
    const ts = getValidTimestamp(event.created_at);
    if (ts > 0) {
      const dt = new Date(ts);
      weekdayCounts[dt.getUTCDay()] += 1;
      hourCounts[dt.getUTCHours()] += 1;
      if (ts < minTs) minTs = ts;
      if (ts > maxTs) maxTs = ts;
    }

    const rName = event.repo?.name || "unknown";
    const entry = repoMap.get(rName) || { events: 0, commits: 0 };
    entry.events += 1;

    switch (event.type) {
      case "PushEvent": {
        pushEventsCount += 1;
        const commitsLen = event.payload?.commits?.length ?? 0;
        const payloadSize = event.payload?.size ?? 0;
        const c = commitsLen > 0 ? commitsLen : payloadSize > 0 ? payloadSize : 1;
        commitsCount += c;
        entry.commits += c;
        break;
      }
      case "PullRequestEvent":
        prsCount += 1;
        break;
      case "IssuesEvent":
      case "IssueCommentEvent":
        issuesCount += 1;
        break;
      case "PullRequestReviewEvent":
      case "PullRequestReviewCommentEvent":
        reviewsCount += 1;
        break;
      case "ReleaseEvent":
        releasesCount += 1;
        break;
      default:
        otherCount += 1;
        break;
    }

    repoMap.set(rName, entry);
  }

  const total = events.length;
  let peakWeekday: string | null = null;
  let peakHourUTC: number | null = null;

  if (total > 0) {
    const maxDayVal = Math.max(...weekdayCounts);
    if (maxDayVal > 0) {
      peakWeekday = WEEKDAY_NAMES[weekdayCounts.indexOf(maxDayVal)];
    }
    const maxHourVal = Math.max(...hourCounts);
    if (maxHourVal > 0) {
      peakHourUTC = hourCounts.indexOf(maxHourVal);
    }
  }

  const mixRaw = [
    { key: "push", label: "Pushes", count: pushEventsCount },
    { key: "pr", label: "Pull requests", count: prsCount },
    { key: "issue", label: "Issues & comments", count: issuesCount },
    { key: "review", label: "Reviews", count: reviewsCount },
    { key: "release", label: "Releases", count: releasesCount },
    { key: "other", label: "Other", count: otherCount },
  ].filter((item) => item.count > 0);

  const eventMix = mixRaw.map((item) => ({
    ...item,
    percentage: total > 0 ? Math.max(1, Math.round((item.count / total) * 100)) : 0,
  }));

  const topActiveRepos = Array.from(repoMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.events - a.events || b.commits - a.commits)
    .slice(0, 5);

  const spanDays =
    minTs < Infinity && maxTs > -Infinity
      ? Math.max(1, Math.round((maxTs - minTs) / (24 * 60 * 60 * 1000)))
      : null;

  return {
    totalEventsAnalyzed: total,
    weekdayCounts,
    hourCounts,
    peakWeekday,
    peakHourUTC,
    eventMix,
    topActiveRepos,
    pushEventsCount,
    commitsCount,
    prsCount,
    issuesCount,
    reviewsCount,
    releasesCount,
    spanDays,
  };
}

export function generateInsights(
  user: GitHubUser,
  repos: GitHubRepo[],
  events: GitHubEvent[] = []
): DeveloperInsights {
  const authoredRepos = repos.filter((r) => !r.fork);
  const forkedRepos = repos.filter((r) => r.fork);
  const archivedRepos = repos.filter((r) => r.archived);

  const authenticStars = authoredRepos.reduce(
    (acc, repo) => acc + (repo.stargazers_count || 0),
    0
  );
  const totalForksReceived = authoredRepos.reduce(
    (acc, repo) => acc + (repo.forks_count || 0),
    0
  );
  const authoredCount = authoredRepos.length;
  const forkedCount = forkedRepos.length;

  const createdTs = getValidTimestamp(user.created_at);
  const joinedYear = createdTs > 0 ? new Date(createdTs).getUTCFullYear() : new Date().getUTCFullYear();
  const tenureYears =
    createdTs > 0
      ? Math.max(1, Math.floor((Date.now() - createdTs) / (365.25 * 24 * 60 * 60 * 1000)))
      : 1;

  let lastActiveDaysAgo: number | null = null;
  const pushDates = repos.map((r) => getValidTimestamp(r.pushed_at)).filter((t) => t > 0);
  const eventDates = events.map((e) => getValidTimestamp(e.created_at)).filter((t) => t > 0);

  const allActivityTimestamps = [...pushDates, ...eventDates];
  if (allActivityTimestamps.length > 0) {
    const mostRecent = Math.max(...allActivityTimestamps);
    lastActiveDaysAgo = Math.max(
      0,
      Math.floor((Date.now() - mostRecent) / (24 * 60 * 60 * 1000))
    );
  }
  const isActiveCoder = lastActiveDaysAgo !== null && lastActiveDaysAgo <= 45;

  const totalKB = authoredRepos.reduce((acc, r) => acc + Math.max(0, r.size || 0), 0);
  const codebaseSizeMB = Math.round((totalKB / 1024) * 10) / 10;
  const avgRepoSizeKB =
    authoredRepos.length > 0 ? Math.round(totalKB / authoredRepos.length) : 0;

  const followerRatio =
    user.following > 0
      ? Math.round((user.followers / user.following) * 10) / 10
      : user.followers;

  const topAuthored =
    [...authoredRepos].sort((a, b) => {
      if (b.stargazers_count !== a.stargazers_count) {
        return b.stargazers_count - a.stargazers_count;
      }
      return scoreRepoImpact(b) - scoreRepoImpact(a);
    })[0] || null;

  const activity = analyzeActivity(events);

  // Primary languages (>=15% of authored repos)
  const langCounts: Record<string, number> = {};
  let totalLangs = 0;
  for (const r of authoredRepos) {
    if (r.language) {
      langCounts[r.language] = (langCounts[r.language] || 0) + 1;
      totalLangs++;
    }
  }
  const primaryLanguages = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .filter(([, count]) => totalLangs > 0 && count / totalLangs >= 0.15)
    .slice(0, 3)
    .map(([name]) => name);

  // Hygiene metrics strictly on authored repos
  const licenseCounts = new Map<string, number>();
  let licensedReposCount = 0;
  let describedReposCount = 0;
  let taggedReposCount = 0;
  let activeReposCount = 0;
  let authoredArchivedCount = 0;

  const now = Date.now();
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (const repo of authoredRepos) {
    if (repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION") {
      licensedReposCount++;
      licenseCounts.set(
        repo.license.spdx_id,
        (licenseCounts.get(repo.license.spdx_id) || 0) + 1
      );
    }
    if (repo.description && repo.description.trim().length >= 8) {
      describedReposCount++;
    }
    if (repo.topics && repo.topics.length > 0) {
      taggedReposCount++;
    }
    if (repo.archived) {
      authoredArchivedCount++;
    }
    const pushedTs = getValidTimestamp(repo.pushed_at);
    if (pushedTs > 0 && now - pushedTs <= ninetyDaysMs) {
      activeReposCount++;
    }
  }

  const denom = authoredRepos.length;
  const hygiene: HygieneMetrics = {
    descriptionCoverage: denom > 0 ? Math.round((describedReposCount / denom) * 100) : 0,
    licenseCoverage: denom > 0 ? Math.round((licensedReposCount / denom) * 100) : 0,
    topicsCoverage: denom > 0 ? Math.round((taggedReposCount / denom) * 100) : 0,
    activeMaintenanceRatio: denom > 0 ? Math.round((activeReposCount / denom) * 100) : 0,
    nonArchivedRatio:
      denom > 0 ? Math.round(((denom - authoredArchivedCount) / denom) * 100) : 0,
    licensedReposCount,
    describedReposCount,
    taggedReposCount,
    activeReposCount,
    archivedReposCount: authoredArchivedCount,
    totalAuthoredCount: denom,
  };

  const licenseStats: LicenseStat[] = Array.from(licenseCounts.entries())
    .map(([spdxId, count]) => ({ spdxId, count }))
    .sort((a, b) => b.count - a.count);
  const licenses = licenseStats.map((l) => l.spdxId);

  // Tech stack & domain classification signals
  const stackCounts = new Map<string, number>();
  const domainScores: Record<string, { score: number; signals: Set<string> }> = {
    systems: { score: 0, signals: new Set() },
    web: { score: 0, signals: new Set() },
    mobile: { score: 0, signals: new Set() },
    ai: { score: 0, signals: new Set() },
    devops: { score: 0, signals: new Set() },
    security: { score: 0, signals: new Set() },
    hardware: { score: 0, signals: new Set() },
  };

  for (const repo of authoredRepos) {
    const lang = (repo.language || "").toLowerCase();
    const text = `${repo.name} ${repo.description || ""}`.toLowerCase();

    for (const topic of repo.topics || []) {
      const t = topic.toLowerCase();
      stackCounts.set(t, (stackCounts.get(t) || 0) + 1);

      if (["react", "nextjs", "vue", "svelte", "astro", "tailwind", "tailwindcss", "node", "nodejs", "frontend", "fullstack"].includes(t)) {
        domainScores.web.score += 2;
        domainScores.web.signals.add(t);
      }
      if (["docker", "kubernetes", "k8s", "terraform", "aws", "gcp", "devops", "ci-cd", "cloud", "linux"].includes(t)) {
        domainScores.devops.score += 2;
        domainScores.devops.signals.add(t);
      }
      if (["ai", "llm", "machine-learning", "deep-learning", "pytorch", "tensorflow", "nlp", "rag", "ml"].includes(t)) {
        domainScores.ai.score += 2;
        domainScores.ai.signals.add(t);
      }
      if (["flutter", "react-native", "ios", "android", "swift", "kotlin", "jetpack-compose", "mobile"].includes(t)) {
        domainScores.mobile.score += 2;
        domainScores.mobile.signals.add(t);
      }
      if (["security", "cryptography", "pentest", "ctf", "reverse-engineering", "infosec", "secops"].includes(t)) {
        domainScores.security.score += 3;
        domainScores.security.signals.add(t);
      }
      if (["ble", "bluetooth", "iot", "arduino", "esp32", "raspberry-pi", "embedded", "firmware", "hardware"].includes(t)) {
        domainScores.hardware.score += 3;
        domainScores.hardware.signals.add(t);
      }
      if (["compiler", "systems", "kernel", "wasm", "ebpf", "database", "cli"].includes(t)) {
        domainScores.systems.score += 2;
        domainScores.systems.signals.add(t);
      }
    }

    if (["typescript", "javascript", "html", "css", "vue", "svelte"].includes(lang)) {
      domainScores.web.score += 1;
      domainScores.web.signals.add(repo.language!);
    }
    if (["rust", "c", "c++", "zig", "go"].includes(lang)) {
      domainScores.systems.score += 2;
      domainScores.systems.signals.add(repo.language!);
    }
    if (["python", "jupyter notebook", "r", "julia"].includes(lang)) {
      domainScores.ai.score += 1;
      domainScores.ai.signals.add(repo.language!);
    }
    if (["dart", "swift", "kotlin"].includes(lang)) {
      domainScores.mobile.score += 2;
      domainScores.mobile.signals.add(repo.language!);
    }
    if (["dockerfile", "hcl", "shell", "nix"].includes(lang)) {
      domainScores.devops.score += 1;
      domainScores.devops.signals.add(repo.language!);
    }
    if (/\b(llm|neural|embedding|ocr|pytorch|transformer)\b/.test(text)) {
      domainScores.ai.score += 1;
    }
    if (/\b(firmware|ble|protocol|esp32|watch)\b/.test(text)) {
      domainScores.hardware.score += 1;
    }
  }

  const allTopics = Array.from(stackCounts.entries())
    .filter(([t]) => t.length > 1 && !["repo", "test", "demo", "project", "app"].includes(t))
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);

  const techStack = allTopics.slice(0, 14);

  // Archetype determination with transparent signals
  let archetype = "Full-Stack Builder";
  let archetypeDescription =
    "Ships across application layers, combining UI craft, backend logic, and practical tooling.";
  let archetypeSignals: string[] = primaryLanguages.slice(0, 3);

  const rankedDomains = Object.entries(domainScores).sort(
    (a, b) => b[1].score - a[1].score
  );
  const topDomain = rankedDomains[0];

  if (user.type === "Organization") {
    archetype = "Engineering Organization";
    archetypeDescription =
      "Publishes collaborative repositories and shared infrastructure maintained by multiple contributors.";
    archetypeSignals = [`${authoredCount} original repos`, `${authenticStars.toLocaleString()} stars`];
  } else if (authenticStars >= 1000) {
    archetype = "Open-Source Maintainer";
    archetypeDescription =
      "Authors widely adopted public software with sustained community stars, forks, and ecosystem reach.";
    archetypeSignals = [
      `${authenticStars.toLocaleString()} original stars`,
      `${totalForksReceived.toLocaleString()} forks`,
      ...primaryLanguages.slice(0, 2),
    ];
  } else if (topDomain && topDomain[1].score >= 4) {
    const signals = Array.from(topDomain[1].signals).slice(0, 4);
    switch (topDomain[0]) {
      case "systems":
        archetype = "Systems & Performance Engineer";
        archetypeDescription =
          "Focuses on low-level runtimes, compiled languages, CLI tooling, and performance-sensitive software.";
        break;
      case "ai":
        archetype = "AI & Data Engineer";
        archetypeDescription =
          "Builds machine learning workflows, inference pipelines, and data-driven applications.";
        break;
      case "devops":
        archetype = "Cloud & Infrastructure Engineer";
        archetypeDescription =
          "Works heavily with containers, deployment automation, cloud primitives, and developer platforms.";
        break;
      case "mobile":
        archetype = "Mobile Product Engineer";
        archetypeDescription =
          "Crafts native and cross-platform mobile applications with device-level polish.";
        break;
      case "security":
        archetype = "Security Researcher";
        archetypeDescription =
          "Explores reverse engineering, protocol analysis, cryptography, and defensive tooling.";
        break;
      case "hardware":
        archetype = "Hardware & Embedded Tinkerer";
        archetypeDescription =
          "Bridges software and physical devices via protocols, firmware, and local hardware integrations.";
        break;
      case "web":
        archetype = "Modern Web Architect";
        archetypeDescription =
          "Engineers responsive interfaces, design systems, and full-stack web applications.";
        break;
    }
    archetypeSignals = signals;
  }

  // Workflow rhythm
  let rhythm = "Steady Maintainer";
  if (lastActiveDaysAgo !== null && lastActiveDaysAgo <= 7 && (activity.commitsCount >= 8 || activity.pushEventsCount >= 4)) {
    rhythm = "High-Velocity Shipper";
  } else if (lastActiveDaysAgo !== null && lastActiveDaysAgo <= 21) {
    rhythm = "Active Contributor";
  } else if (lastActiveDaysAgo !== null && lastActiveDaysAgo <= 60) {
    rhythm = "Regular Builder";
  } else if (lastActiveDaysAgo !== null && lastActiveDaysAgo > 180) {
    rhythm = "Low Recent Cadence";
  }

  // Transparent 5-Axis Score (0..100)
  // 1. Activity & Recency (25)
  let activityPts = 0;
  if (lastActiveDaysAgo !== null) {
    if (lastActiveDaysAgo <= 3) activityPts += 13;
    else if (lastActiveDaysAgo <= 14) activityPts += 11;
    else if (lastActiveDaysAgo <= 45) activityPts += 8;
    else if (lastActiveDaysAgo <= 120) activityPts += 4;
    else activityPts += 1;
  }
  if (activity.totalEventsAnalyzed >= 50) activityPts += 7;
  else if (activity.totalEventsAnalyzed >= 20) activityPts += 5;
  else if (activity.totalEventsAnalyzed >= 5) activityPts += 3;
  else if (activity.totalEventsAnalyzed > 0) activityPts += 1;
  activityPts += Math.min(5, Math.round((hygiene.activeMaintenanceRatio / 100) * 5));
  activityPts = Math.min(25, activityPts);

  // 2. Open Source Impact (25) - log scale so 50 stars feels great and 50k hits cap
  const starPts = Math.min(18, Math.round(Math.log10(1 + authenticStars) * 4.5));
  const forkPts = Math.min(7, Math.round(Math.log10(1 + totalForksReceived) * 2.3));
  const impactPts = Math.min(25, starPts + forkPts);

  // 3. Originality & Output (20)
  const authoredRatio =
    authoredCount + forkedCount > 0 ? authoredCount / (authoredCount + forkedCount) : 0;
  const ratioPts = Math.round(authoredRatio * 10);
  const volumePts = Math.min(10, Math.round(Math.log10(1 + authoredCount) * 6.2));
  const originalityPts = Math.min(20, ratioPts + volumePts);

  // 4. Engineering Hygiene (15)
  const hygienePts = Math.min(
    15,
    Math.round(
      (hygiene.descriptionCoverage / 100) * 5 +
        (hygiene.licenseCoverage / 100) * 4 +
        (hygiene.topicsCoverage / 100) * 3 +
        (hygiene.nonArchivedRatio / 100) * 3
    )
  );

  // 5. Community & Tenure (15)
  const followerPts = Math.min(9, Math.round(Math.log10(1 + user.followers) * 2.8));
  const tenurePts = Math.min(6, Math.round(Math.min(tenureYears, 10) * 0.6));
  const communityPts = Math.min(15, followerPts + tenurePts);

  const scoreAxes: ScoreAxis[] = [
    {
      key: "activity",
      label: "Activity & Recency",
      score: activityPts,
      max: 25,
      detail:
        lastActiveDaysAgo === null
          ? "No public push timestamps detected."
          : `Last active ${lastActiveDaysAgo === 0 ? "today" : `${lastActiveDaysAgo}d ago`} · ${activity.totalEventsAnalyzed} recent public events`,
    },
    {
      key: "impact",
      label: "Original Impact",
      score: impactPts,
      max: 25,
      detail: `${authenticStars.toLocaleString()} stars and ${totalForksReceived.toLocaleString()} forks on authored repos`,
    },
    {
      key: "originality",
      label: "Originality & Output",
      score: originalityPts,
      max: 20,
      detail: `${Math.round(authoredRatio * 100)}% original (${authoredCount} authored / ${forkedCount} forked)`,
    },
    {
      key: "hygiene",
      label: "Repo Hygiene",
      score: hygienePts,
      max: 15,
      detail: `${hygiene.descriptionCoverage}% described · ${hygiene.licenseCoverage}% licensed · ${hygiene.topicsCoverage}% tagged`,
    },
    {
      key: "community",
      label: "Community & Tenure",
      score: communityPts,
      max: 15,
      detail: `${user.followers.toLocaleString()} followers · ${tenureYears}y account tenure`,
    },
  ];

  const healthScore = Math.min(
    100,
    Math.max(0, scoreAxes.reduce((sum, axis) => sum + axis.score, 0))
  );
  const grade = gradeFromScore(healthScore);

  // Clean typographic milestones (no emoji spam)
  const achievements: string[] = [];
  if (tenureYears >= 8) achievements.push(`Veteran · ${tenureYears} Years`);
  else if (tenureYears >= 4) achievements.push(`Established · ${tenureYears} Years`);
  if (authenticStars >= 1000) achievements.push("High-Impact Author (1k+ stars)");
  else if (authenticStars >= 50) achievements.push(`Starred Author (${authenticStars.toLocaleString()})`);
  if (authoredCount >= 25) achievements.push(`Prolific Shipper (${authoredCount} repos)`);
  if (hygiene.licenseCoverage >= 60 && licensedReposCount >= 3) achievements.push("Open-Source Steward");
  if (activity.prsCount >= 5) achievements.push("Active Collaborator (PRs)");
  if (activity.reviewsCount >= 3) achievements.push("Code Reviewer");
  if (Object.keys(langCounts).length >= 5) achievements.push("Polyglot Builder");
  if (achievements.length === 0) achievements.push("Active Explorer");

  return {
    healthScore,
    grade,
    scoreAxes,
    archetype,
    archetypeDescription,
    archetypeSignals,
    rhythm,
    techStack,
    allTopics,
    achievements,
    authenticStars,
    totalForksReceived,
    authoredReposCount: authoredCount,
    forkedReposCount: forkedCount,
    archivedReposCount: archivedRepos.length,
    tenureYears,
    joinedYear,
    lastActiveDaysAgo,
    isActiveCoder,
    recentCommitsCount: activity.commitsCount,
    recentPRsCount: activity.prsCount,
    licenses,
    licenseStats,
    codebaseSizeMB,
    avgRepoSizeKB,
    primaryLanguages,
    topRepoName: topAuthored ? topAuthored.name : null,
    topRepoUrl: topAuthored ? topAuthored.html_url : null,
    topRepoCloneUrl: topAuthored ? `${topAuthored.html_url}.git` : null,
    followerRatio,
    hygiene,
    activity,
    recentEvents: events.slice(0, 24),
  };
}