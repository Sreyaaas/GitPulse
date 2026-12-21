import { DeveloperInsights, GitHubUser, LanguageStat } from "@/types/github";

export function buildMarkdownBrief(
  user: GitHubUser,
  insights: DeveloperInsights,
  languages: LanguageStat[],
  profileUrl: string
): string {
  const topLangs = languages
    .slice(0, 4)
    .map((l) => `- **${l.name}** — ${l.percentage}% (${l.count} repos)`)
    .join("\n");

  const axes = insights.scoreAxes
    .map((a) => `| ${a.label} | ${a.score}/${a.max} | ${a.detail} |`)
    .join("\n");

  return [
    `# Developer Dossier: ${user.name || user.login} (@${user.login})`,
    "",
    user.bio ? `> ${user.bio}` : "",
    user.bio ? "" : null,
    `- **GitPulse Score:** ${insights.healthScore}/100 (${insights.grade})`,
    `- **Archetype:** ${insights.archetype}`,
    `- **Cadence:** ${insights.rhythm}`,
    `- **Original Stars:** ${insights.authenticStars.toLocaleString()} across ${insights.authoredReposCount} authored repos (${insights.forkedReposCount} forks)`,
    `- **Followers:** ${user.followers.toLocaleString()} · **Tenure:** ${insights.tenureYears}y (joined ${insights.joinedYear})`,
    user.location ? `- **Location:** ${user.location}` : null,
    user.company ? `- **Company:** ${user.company}` : null,
    user.hireable ? `- **Status:** Open to opportunities` : null,
    insights.topRepoName && insights.topRepoUrl
      ? `- **Flagship Repo:** [${insights.topRepoName}](${insights.topRepoUrl})`
      : null,
    `- **GitHub:** ${user.html_url}`,
    profileUrl ? `- **GitPulse Dossier:** ${profileUrl}` : null,
    "",
    "## Score Breakdown",
    "",
    "| Dimension | Score | Evidence |",
    "| :--- | ---: | :--- |",
    axes,
    "",
    "## Primary Languages (Authored Repos)",
    "",
    topLangs || "- No primary language metadata reported",
    "",
    "## Engineering Hygiene",
    "",
    `- Description coverage: ${insights.hygiene.descriptionCoverage}%`,
    `- Open-source licensing: ${insights.hygiene.licenseCoverage}%${insights.licenses.length > 0 ? ` (${insights.licenses.slice(0, 4).join(", ")})` : ""}`,
    `- Topic tagging: ${insights.hygiene.topicsCoverage}%`,
    `- Active in last 90d: ${insights.hygiene.activeMaintenanceRatio}%`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildPlainTextBrief(
  user: GitHubUser,
  insights: DeveloperInsights,
  languages: LanguageStat[],
  profileUrl: string
): string {
  const topLangs = languages
    .slice(0, 3)
    .map((l) => `${l.name} (${l.percentage}%)`)
    .join(", ");

  return [
    `GITPULSE DOSSIER — ${user.name || user.login} (@${user.login})`,
    `Score: ${insights.healthScore}/100 (${insights.grade}) · ${insights.archetype}`,
    `Cadence: ${insights.rhythm} · Last active: ${insights.lastActiveDaysAgo === null ? "Unknown" : insights.lastActiveDaysAgo === 0 ? "today" : `${insights.lastActiveDaysAgo}d ago`}`,
    `Output: ${insights.authoredReposCount} original repos (${insights.forkedReposCount} forks) · ${insights.authenticStars.toLocaleString()} original stars`,
    `Stack: ${topLangs || "Not specified"}`,
    `Hygiene: ${insights.hygiene.licenseCoverage}% licensed · ${insights.hygiene.descriptionCoverage}% described`,
    `Tenure: ${insights.tenureYears}y (since ${insights.joinedYear}) · ${user.followers.toLocaleString()} followers`,
    user.hireable ? "Availability: Open to hire" : null,
    `GitHub: ${user.html_url}`,
    profileUrl ? `Dossier: ${profileUrl}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildJsonTelemetry(
  user: GitHubUser,
  insights: DeveloperInsights,
  languages: LanguageStat[]
): string {
  return JSON.stringify(
    {
      schema: "gitpulse/v2",
      generatedAt: new Date().toISOString(),
      profile: {
        login: user.login,
        name: user.name,
        type: user.type || "User",
        bio: user.bio,
        location: user.location,
        company: user.company,
        followers: user.followers,
        publicRepos: user.public_repos,
        joinedYear: insights.joinedYear,
        url: user.html_url,
      },
      score: {
        total: insights.healthScore,
        grade: insights.grade,
        axes: insights.scoreAxes,
      },
      signals: {
        archetype: insights.archetype,
        archetypeSignals: insights.archetypeSignals,
        rhythm: insights.rhythm,
        authenticStars: insights.authenticStars,
        totalForksReceived: insights.totalForksReceived,
        authoredReposCount: insights.authoredReposCount,
        forkedReposCount: insights.forkedReposCount,
        codebaseSizeMB: insights.codebaseSizeMB,
        lastActiveDaysAgo: insights.lastActiveDaysAgo,
        hygiene: insights.hygiene,
      },
      languages: languages.map((l) => ({
        name: l.name,
        repos: l.count,
        repoSharePct: l.percentage,
        sizeKB: l.bytesKB,
        sizeSharePct: l.bytesPercentage,
      })),
      techStack: insights.techStack,
      licenses: insights.licenseStats,
    },
    null,
    2
  );
}
