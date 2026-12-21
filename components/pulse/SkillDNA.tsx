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
      label: "OS licenses",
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
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Language Distribution with Repo vs KB toggle */}
      <div className="lg:col-span-6 editorial-panel rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-subtle)]">
                Language Footprint
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Authored repositories only
              </p>
            </div>

            <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setMode("count")}
                className={`px-2.5 py-1 rounded-[4px] transition-colors cursor-pointer ${
                  mode === "count"
                    ? "bg-[var(--surface)] text-[var(--ink)] font-medium shadow-xs"
                    : "text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                }`}
              >
                By repos
              </button>
              <button
                type="button"
                onClick={() => setMode("size")}
                className={`px-2.5 py-1 rounded-[4px] transition-colors cursor-pointer ${
                  mode === "size"
                    ? "bg-[var(--surface)] text-[var(--ink)] font-medium shadow-xs"
                    : "text-[var(--ink-subtle)] hover:text-[var(--ink)]"
                }`}
              >
                By KB
              </button>
            </div>
          </div>

          {sortedLanguages.length === 0 ? (
            <p className="text-sm text-[var(--ink-subtle)] py-4">
              No language metadata detected across public repositories.
            </p>
          ) : (
            <>
              <div className="w-full h-2.5 rounded-[2px] overflow-hidden flex bg-[var(--surface-muted)]">
                {sortedLanguages.map((lang) => {
                  const pct = mode === "size" ? lang.bytesPercentage : lang.percentage;
                  return (
                    <div
                      key={lang.name}
                      style={{
                        width: `${(pct / totalPct) * 100}%`,
                        backgroundColor: lang.color,
                      }}
                      className="h-full transition-all duration-300"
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
                      className="py-2 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                          style={{ backgroundColor: lang.color }}
                        />
                        <span className="font-medium text-[var(--ink)] truncate">
                          {lang.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums shrink-0">
                        <span className="text-[var(--ink-subtle)] hidden sm:inline">
                          {mode === "size"
                            ? `${lang.count} ${lang.count === 1 ? "repo" : "repos"}`
                            : formatSize(lang.bytesKB)}
                        </span>
                        <span className="text-[var(--ink)] font-medium w-10 text-right">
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

        {/* Detected Topics */}
        {insights.techStack.length > 0 && (
          <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              Frequent repository topics
            </div>
            <div className="flex flex-wrap gap-1.5">
              {insights.techStack.map((topic) => (
                <span
                  key={topic}
                  className="px-2 py-0.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] font-mono text-[11px] text-[var(--ink-muted)]"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Archetype Classification + Hygiene Audit */}
      <div className="lg:col-span-6 editorial-panel rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-6">
        <div className="space-y-4 pb-5 border-b border-[var(--border)]">
          <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-subtle)]">
            Profile Classification
          </div>
          <div>
            <h3 className="font-serif text-2xl font-normal text-[var(--ink)] tracking-tight">
              {insights.archetype}
            </h3>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed mt-1.5">
              {insights.archetypeDescription}
            </p>
          </div>
          {insights.archetypeSignals.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="text-[var(--ink-subtle)] mr-1">Signals:</span>
              {insights.archetypeSignals.map((sig) => (
                <span
                  key={sig}
                  className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                >
                  {sig}
                </span>
              ))}
            </div>
          )}

          {insights.achievements.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {insights.achievements.map((badge) => (
                <span
                  key={badge}
                  className="px-2 py-0.5 rounded border border-[var(--border)] text-[11px] text-[var(--ink-muted)] font-medium"
                >
                  {badge}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Engineering Hygiene Checklist */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              Repository Hygiene Audit
            </span>
            <span className="font-mono text-[10px] text-[var(--ink-subtle)]">
              {insights.hygiene.archivedReposCount} archived
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {hygieneRows.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-[var(--ink-muted)]">{row.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink)] font-medium">
                    {row.pct}%{" "}
                    <span className="text-[var(--ink-subtle)] font-normal">
                      ({row.detail})
                    </span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-[2px] bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className={`h-full rounded-[2px] ${
                      row.pct >= 65 ? "bg-[var(--positive)]" : "bg-[var(--ink)]/75"
                    }`}
                    style={{ width: `${Math.max(2, row.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {insights.licenseStats.length > 0 && (
            <div className="pt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="text-[var(--ink-subtle)]">Licenses:</span>
              {insights.licenseStats.slice(0, 5).map((lic) => (
                <span
                  key={lic.spdxId}
                  className="px-2 py-0.5 rounded bg-[var(--positive-soft)] text-[var(--positive)]"
                >
                  {lic.spdxId} ×{lic.count}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}