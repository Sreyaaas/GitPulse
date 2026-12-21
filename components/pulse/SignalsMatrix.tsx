import { DeveloperInsights } from "@/types/github";
import { formatCompactNumber, formatSize } from "@/lib/github/utils";

export default function SignalsMatrix({
  insights,
}: {
  insights: DeveloperInsights;
}) {
  const totalSampled = insights.authoredReposCount + insights.forkedReposCount;
  const originalRatio =
    totalSampled > 0
      ? Math.round((insights.authoredReposCount / totalSampled) * 100)
      : 100;

  const lastActiveText =
    insights.lastActiveDaysAgo === null
      ? "Dormant"
      : insights.lastActiveDaysAgo === 0
      ? "Today"
      : insights.lastActiveDaysAgo === 1
      ? "Yesterday"
      : `${insights.lastActiveDaysAgo}d ago`;

  const metrics = [
    {
      label: "Original stars",
      value: formatCompactNumber(insights.authenticStars),
      sub: `${formatCompactNumber(insights.totalForksReceived)} forks received`,
    },
    {
      label: "Originality",
      value: `${originalRatio}%`,
      sub: `${insights.authoredReposCount} authored · ${insights.forkedReposCount} forks`,
    },
    {
      label: "Last activity",
      value: lastActiveText,
      sub: `${insights.activity.totalEventsAnalyzed} recent events`,
    },
    {
      label: "Footprint",
      value: `${insights.codebaseSizeMB} MB`,
      sub: `Avg ${formatSize(insights.avgRepoSizeKB)} / repo`,
    },
    {
      label: "License hygiene",
      value: `${insights.hygiene.licenseCoverage}%`,
      sub:
        insights.licenses.length > 0
          ? `Primary: ${insights.licenses[0]}`
          : "None declared",
    },
  ];

  return (
    <section
      className="editorial-panel rounded-lg grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 overflow-hidden"
      aria-label="Key developer metrics"
    >
      {metrics.map((metric, idx) => (
        <div
          key={metric.label}
          className={`p-4 sm:p-5 border-[var(--border)] ${
            idx > 0 ? "lg:border-l" : ""
          } ${idx >= 2 ? "border-t lg:border-t-0" : ""} ${
            idx % 2 === 1 ? "border-l sm:border-l" : ""
          } ${idx === 4 ? "col-span-2 sm:col-span-1" : ""}`}
        >
          <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-[var(--ink-subtle)] mb-2">
            {metric.label}
          </div>
          <div className="font-mono text-2xl font-semibold text-[var(--ink)] tracking-tight tabular-nums leading-none mb-1.5">
            {metric.value}
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] truncate">
            {metric.sub}
          </div>
        </div>
      ))}
    </section>
  );
}
