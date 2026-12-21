import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CompareForm from "@/components/compare/CompareForm";
import { getGitHubData } from "@/lib/github/api";
import { calculateLanguages } from "@/lib/github/language";
import { generateInsights } from "@/lib/github/parser";
import { formatCompactNumber } from "@/lib/github/utils";
import { ArrowUpRight, AlertTriangle } from "lucide-react";

interface Props {
  searchParams: Promise<{ a?: string; b?: string }>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { a, b } = await searchParams;
  if (a && b) {
    return {
      title: `@${a} vs @${b} — Compare`,
      description: `Side-by-side GitHub engineering dossier comparison between @${a} and @${b}.`,
    };
  }
  return {
    title: "Compare Developers",
    description:
      "Compare two public GitHub profiles side by side across index score, originality, activity cadence, hygiene, and languages.",
  };
}

export default async function ComparePage({ searchParams }: Props) {
  const { a = "", b = "" } = await searchParams;
  const hasBoth = Boolean(a.trim() && b.trim());

  const [resA, resB] = hasBoth
    ? await Promise.all([getGitHubData(a), getGitHubData(b)])
    : [null, null];

  const validComparison = resA?.ok && resB?.ok;

  const left = validComparison
    ? {
        user: resA.data.user,
        insights: generateInsights(resA.data.user, resA.data.repos, resA.data.events),
        languages: calculateLanguages(resA.data.repos),
      }
    : null;

  const right = validComparison
    ? {
        user: resB.data.user,
        insights: generateInsights(resB.data.user, resB.data.repos, resB.data.events),
        languages: calculateLanguages(resB.data.repos),
      }
    : null;

  const sharedTopics =
    left && right
      ? left.insights.techStack.filter((t) => right.insights.techStack.includes(t))
      : [];

  const sharedLanguages =
    left && right
      ? left.languages
          .map((l) => l.name)
          .filter((name) => right.languages.some((rl) => rl.name === name))
      : [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-20 space-y-8">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-subtle)]">
            <span className="w-2 h-2 rounded-[2px] bg-[var(--accent)]" aria-hidden="true" />
            <span>Head-to-head comparison</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-[-0.02em] text-[var(--ink)]">
            Compare two GitHub dossiers.
          </h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Evaluate public output, repository hygiene, language overlap, and transparent 5-axis scores side by side.
          </p>
        </div>

        <CompareForm initialA={a} initialB={b} />

        {/* Partial / Error Feedback */}
        {hasBoth && (!resA?.ok || !resB?.ok) && (
          <div className="editorial-panel rounded-lg p-6 space-y-2 text-sm">
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent)] uppercase tracking-[0.08em]">
              <AlertTriangle size={14} />
              <span>Could not complete comparison</span>
            </div>
            {resA && !resA.ok && (
              <p className="text-[var(--ink-muted)]">
                <strong>@{a}:</strong> {resA.message}
              </p>
            )}
            {resB && !resB.ok && (
              <p className="text-[var(--ink-muted)]">
                <strong>@{b}:</strong> {resB.message}
              </p>
            )}
          </div>
        )}

        {/* Comparison Results */}
        {left && right && (
          <div className="space-y-6">
            {/* Profile Headers Side-by-Side */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[left, right].map((side, idx) => (
                <div
                  key={side.user.login}
                  className="editorial-panel rounded-lg p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative w-14 h-14 rounded-lg border border-[var(--border-strong)] overflow-hidden shrink-0 bg-[var(--surface-muted)]">
                      <Image
                        src={side.user.avatar_url}
                        alt={side.user.login}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/pulse/${encodeURIComponent(side.user.login)}`}
                        className="font-serif text-2xl font-normal text-[var(--ink)] hover:text-[var(--accent)] transition-colors truncate block leading-tight"
                      >
                        {side.user.name || side.user.login}
                      </Link>
                      <div className="font-mono text-xs text-[var(--ink-muted)] truncate mt-0.5">
                        @{side.user.login} · {side.insights.archetype}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 font-mono text-[10px] text-[var(--ink-subtle)]">
                        <span
                          className={`w-2 h-2 rounded-[2px] ${
                            idx === 0 ? "bg-[var(--accent)]" : "bg-[var(--ink)]"
                          }`}
                        />
                        <span>{side.insights.rhythm}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-2xl font-bold tabular-nums text-[var(--ink)] leading-none">
                      {side.insights.healthScore}
                    </div>
                    <div className="mt-1 inline-block px-2 py-0.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] font-mono text-[11px] font-semibold text-[var(--ink)]">
                      {side.insights.grade}
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* 5-Axis Score Duel */}
            <section className="editorial-panel rounded-lg p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-subtle)]">
                  5-Axis Index Breakdown
                </h2>
                <div className="flex items-center gap-4 font-mono text-[11px] text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--accent)]" />@{left.user.login}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--ink)]" />@{right.user.login}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {left.insights.scoreAxes.map((axisA, i) => {
                  const axisB = right.insights.scoreAxes[i];
                  const pctA = Math.round((axisA.score / axisA.max) * 100);
                  const pctB = Math.round((axisB.score / axisB.max) * 100);
                  return (
                    <div key={axisA.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--ink)]">{axisA.label}</span>
                        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
                          <strong className={axisA.score > axisB.score ? "text-[var(--accent)]" : ""}>
                            {axisA.score}
                          </strong>{" "}
                          vs{" "}
                          <strong className={axisB.score > axisA.score ? "text-[var(--ink)]" : ""}>
                            {axisB.score}
                          </strong>{" "}
                          <span className="text-[var(--ink-subtle)]">/ {axisA.max}</span>
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 rounded-[2px] bg-[var(--surface-muted)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--accent)] rounded-[2px]"
                            style={{ width: `${Math.max(2, pctA)}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-[2px] bg-[var(--surface-muted)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--ink)] rounded-[2px]"
                            style={{ width: `${Math.max(2, pctB)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Metrics Ledger Table */}
            <section className="editorial-panel rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                    <th className="py-3 px-5 font-medium">Metric</th>
                    <th className="py-3 px-5 font-medium text-right">@{left.user.login}</th>
                    <th className="py-3 px-5 font-medium text-right">@{right.user.login}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono tabular-nums">
                  {[
                    {
                      label: "Original stars",
                      a: left.insights.authenticStars,
                      b: right.insights.authenticStars,
                      fmt: (v: number) => formatCompactNumber(v),
                    },
                    {
                      label: "Forks received",
                      a: left.insights.totalForksReceived,
                      b: right.insights.totalForksReceived,
                      fmt: (v: number) => formatCompactNumber(v),
                    },
                    {
                      label: "Authored repos",
                      a: left.insights.authoredReposCount,
                      b: right.insights.authoredReposCount,
                      fmt: (v: number) => v.toLocaleString(),
                    },
                    {
                      label: "Followers",
                      a: left.user.followers,
                      b: right.user.followers,
                      fmt: (v: number) => formatCompactNumber(v),
                    },
                    {
                      label: "Account tenure",
                      a: left.insights.tenureYears,
                      b: right.insights.tenureYears,
                      fmt: (v: number) => `${v} yrs`,
                    },
                    {
                      label: "Codebase footprint",
                      a: left.insights.codebaseSizeMB,
                      b: right.insights.codebaseSizeMB,
                      fmt: (v: number) => `${v} MB`,
                    },
                    {
                      label: "License coverage",
                      a: left.insights.hygiene.licenseCoverage,
                      b: right.insights.hygiene.licenseCoverage,
                      fmt: (v: number) => `${v}%`,
                    },
                    {
                      label: "Description coverage",
                      a: left.insights.hygiene.descriptionCoverage,
                      b: right.insights.hygiene.descriptionCoverage,
                      fmt: (v: number) => `${v}%`,
                    },
                    {
                      label: "Active repos (90d)",
                      a: left.insights.hygiene.activeReposCount,
                      b: right.insights.hygiene.activeReposCount,
                      fmt: (v: number) => `${v}`,
                    },
                    {
                      label: "Recent public events",
                      a: left.insights.activity.totalEventsAnalyzed,
                      b: right.insights.activity.totalEventsAnalyzed,
                      fmt: (v: number) => `${v}`,
                    },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="py-3 px-5 font-sans text-[var(--ink-muted)] font-medium">
                        {row.label}
                      </td>
                      <td
                        className={`py-3 px-5 text-right ${
                          row.a > row.b
                            ? "text-[var(--ink)] font-semibold"
                            : "text-[var(--ink-subtle)]"
                        }`}
                      >
                        {row.a > row.b && (
                          <span
                            className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent)] mr-2 align-middle"
                            aria-hidden="true"
                          />
                        )}
                        {row.fmt(row.a)}
                      </td>
                      <td
                        className={`py-3 px-5 text-right ${
                          row.b > row.a
                            ? "text-[var(--ink)] font-semibold"
                            : "text-[var(--ink-subtle)]"
                        }`}
                      >
                        {row.b > row.a && (
                          <span
                            className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--ink)] mr-2 align-middle"
                            aria-hidden="true"
                          />
                        )}
                        {row.fmt(row.b)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Languages & Overlap */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[left, right].map((side) => {
                const total = side.languages.reduce((s, l) => s + l.percentage, 0) || 1;
                return (
                  <div key={side.user.login} className="editorial-panel rounded-lg p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                        @{side.user.login} stack
                      </span>
                      {side.insights.topRepoName && side.insights.topRepoUrl && (
                        <a
                          href={side.insights.topRepoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--accent)] hover:underline"
                        >
                          <span>{side.insights.topRepoName}</span>
                          <ArrowUpRight size={11} />
                        </a>
                      )}
                    </div>
                    <div className="h-2.5 w-full rounded-[2px] overflow-hidden flex bg-[var(--surface-muted)]">
                      {side.languages.map((lang) => (
                        <div
                          key={lang.name}
                          style={{
                            width: `${(lang.percentage / total) * 100}%`,
                            backgroundColor: lang.color,
                          }}
                          title={`${lang.name}: ${lang.percentage}%`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--ink-muted)]">
                      {side.languages.slice(0, 5).map((lang) => (
                        <span key={lang.name} className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-[2px]"
                            style={{ backgroundColor: lang.color }}
                          />
                          {lang.name} {lang.percentage}%
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>

            {(sharedLanguages.length > 0 || sharedTopics.length > 0) && (
              <section className="editorial-panel rounded-lg p-5 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-subtle)]">
                  Overlap & shared ground
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-mono">
                  {sharedLanguages.map((lang) => (
                    <span
                      key={lang}
                      className="px-2.5 py-1 rounded bg-[var(--positive-soft)] text-[var(--positive)] font-medium"
                    >
                      {lang}
                    </span>
                  ))}
                  {sharedTopics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-1 rounded bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--ink-muted)]"
                    >
                      #{topic}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
