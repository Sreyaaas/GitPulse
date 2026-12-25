"use client";

import { useState } from "react";
import { DeveloperInsights, LanguageStat } from "@/types/github";
import { formatSize } from "@/lib/github/utils";

export default function SkillDNA({
  languages,
  insights,
}: {
  languages: LanguageStat[];
  insights: DeveloperInsights;
}) {
  const [mode, setMode] = useState<"count" | "size">("count");

  const sortedLanguages = [...languages].sort((a, b) =>
    mode === "size" ? b.bytesKB - a.bytesKB : b.count - a.count
  );

  const totalPct =
    sortedLanguages.reduce(
      (sum, l) => sum + (mode === "size" ? l.bytesPercentage : l.percentage),
      0
    ) || 1;

  const hygieneRows = [
    {
      label: "Descriptions",
      pct: insights.hygiene.descriptionCoverage,
      detail: `${insights.hygiene.describedReposCount}/${insights.hygiene.totalAuthoredCount}`,
    },
    {
      label: "SPDX licenses",
      pct: insights.hygiene.licenseCoverage,
      detail: `${insights.hygiene.licensedReposCount}/${insights.hygiene.totalAuthoredCount}`,
    },
    {
      label: "Topic tags",
      pct: insights.hygiene.topicsCoverage,
      detail: `${insights.hygiene.taggedReposCount}/${insights.hygiene.totalAuthoredCount}`,
    },
    {
      label: "Active (90d)",
      pct: insights.hygiene.activeMaintenanceRatio,
      detail: `${insights.hygiene.activeReposCount}/${insights.hygiene.totalAuthoredCount}`,
    },
  ];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Languages */}
      <div className="lg:col-span-6 spec-panel rounded-md p-5 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Languages (authored repos)
            </h2>

            <div className="inline-flex rounded border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setMode("count")}
                className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                  mode === "count"
                    ? "bg-[var(--bg)] text-[var(--ink)] font-medium border border-[var(--border)]"
                    : "text-[var(--ink-subtle)] hover:text-[var(--ink)] border border-transparent"
                }`}
              >
                By repos
              </button>
              <button
                type="button"
                onClick={() => setMode("size")}
                className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                  mode === "size"
                    ? "bg-[var(--bg)] text-[var(--ink)] font-medium border border-[var(--border)]"
                    : "text-[var(--ink-subtle)] hover:text-[var(--ink)] border border-transparent"
                }`}
              >
                By KB
              </button>
            </div>
          </div>

          {sortedLanguages.length === 0 ? (
            <p className="text-xs text-[var(--ink-subtle)] py-3">
              No language metadata detected across public repositories.
            </p>
          ) : (
            <>
              <div className="w-full h-2 overflow-hidden flex bg-[var(--surface-muted)]">
                {sortedLanguages.map((lang) => {
                  const pct = mode === "size" ? lang.bytesPercentage : lang.percentage;
                  return (
                    <div
                      key={lang.name}
                      style={{
                        width: `${(pct / totalPct) * 100}%`,
                        backgroundColor: lang.color,
                      }}
                      className="h-full"
                      title={`${lang.name}: ${pct}% (${lang.count} repos, ${formatSize(lang.bytesKB)})`}
                    />
                  );
                })}
              </div>

              <div className="divide-y divide-[var(--border)]">
                {sortedLanguages.map((lang) => {
                  const pct = mode === "size" ? lang.bytesPercentage : lang.percentage;
                  return (
                    <div
                      key={lang.name}
                      className="py-1.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                          style={{ backgroundColor: lang.color }}
                        />
                        <span className="text-[var(--ink)] truncate">{lang.name}</span>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="text-[var(--ink-subtle)] hidden sm:inline">
                          {mode === "size"
                            ? `${lang.count} ${lang.count === 1 ? "repo" : "repos"}`
                            : formatSize(lang.bytesKB)}
                        </span>
                        <span className="text-[var(--ink)] font-medium w-9 text-right">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {insights.techStack.length > 0 && (
          <div className="pt-3 border-t border-[var(--border)] flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] text-[var(--ink-subtle)] mr-1">Topics:</span>
            {insights.techStack.map((topic) => (
              <span
                key={topic}
                className="px-1.5 py-0.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] font-mono text-[11px] text-[var(--ink-muted)]"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Classification & Hygiene */}
      <div className="lg:col-span-6 spec-panel rounded-md p-5 flex flex-col justify-between gap-5">
        <div className="space-y-3 pb-4 border-b border-[var(--border)]">
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Classification & hygiene
          </h2>
          <div>
            <div className="text-base font-semibold text-[var(--ink)]">
              {insights.archetype}
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed mt-1">
              {insights.archetypeDescription}
            </p>
          </div>
          {insights.archetypeSignals.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="text-[var(--ink-subtle)] mr-0.5">Matched:</span>
              {insights.archetypeSignals.map((sig) => (
                <span
                  key={sig}
                  className="px-1.5 py-0.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--ink)]"
                >
                  {sig}
                </span>
              ))}
            </div>
          )}
          {insights.achievements.length > 0 && (
            <div className="text-[11px] text-[var(--ink-subtle)] font-mono">
              {insights.achievements.join(" · ")}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--ink)]">Repository hygiene</span>
            <span className="font-mono text-[11px] text-[var(--ink-subtle)]">
              {insights.hygiene.archivedReposCount} archived
            </span>
          </div>

          {insights.hygiene.totalAuthoredCount === 0 ? (
            <p className="text-xs text-[var(--ink-subtle)]">
              No original (non-forked) repositories — hygiene metrics apply to authored repos only.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
              {hygieneRows.map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-[var(--ink-muted)]">{row.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--ink)]">
                      {row.pct}%{" "}
                      <span className="text-[var(--ink-subtle)]">({row.detail})</span>
                    </span>
                  </div>
                  <div className="h-1 w-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className={`h-full ${
                        row.pct >= 65 ? "bg-[var(--positive)]" : "bg-[var(--ink)]"
                      }`}
                      style={{ width: `${Math.max(2, row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {insights.licenseStats.length > 0 && (
            <div className="pt-2 font-mono text-[11px] text-[var(--ink-muted)]">
              <span className="text-[var(--ink-subtle)] mr-1.5">Licenses:</span>
              {insights.licenseStats
                .slice(0, 5)
                .map((lic) => `${lic.spdxId} (${lic.count})`)
                .join(", ")}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}