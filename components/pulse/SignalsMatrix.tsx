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

  const stats = [
    {
      label: "Original stars",
      value: formatCompactNumber(insights.authenticStars),
      note: `${formatCompactNumber(insights.totalForksReceived)} forks`,
    },
    {
      label: "Originality",
      value: `${originalRatio}%`,
      note: `${insights.authoredReposCount} authored / ${insights.forkedReposCount} forked`,
    },
    {
      label: "Cadence",
      value: insights.rhythm,
      note: `${insights.activity.totalEventsAnalyzed} recent events`,
      isText: true,
    },
    {
      label: "Footprint",
      value: `${insights.codebaseSizeMB} MB`,
      note: `avg ${formatSize(insights.avgRepoSizeKB)}`,
    },
    {
      label: "Licensed",
      value: `${insights.hygiene.licenseCoverage}%`,
      note: insights.licenses.length > 0 ? insights.licenses[0] : "none declared",
    },
  ];

  return (
    <section
      className="border-y border-[var(--border)] py-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-4"
      aria-label="Key metrics"
    >
      {stats.map((stat) => (
        <div key={stat.label} className="min-w-0">
          <div className="text-[11px] text-[var(--ink-subtle)]">{stat.label}</div>
          <div
            className={`font-mono font-semibold text-[var(--ink)] tabular-nums mt-0.5 truncate ${
              stat.isText ? "text-sm leading-6" : "text-lg leading-6"
            }`}
          >
            {stat.value}
          </div>
          <div className="font-mono text-[10.5px] text-[var(--ink-subtle)] truncate">
            {stat.note}
          </div>
        </div>
      ))}
    </section>
  );
}
