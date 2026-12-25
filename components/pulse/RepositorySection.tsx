"use client";

import { useMemo, useState } from "react";
import { GitHubRepo } from "@/types/github";
import {
  Star,
  GitFork,
  Search,
  LayoutGrid,
  List,
  Terminal,
  Check,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import { getLanguageColor } from "@/lib/github/language";
import { scoreRepoImpact } from "@/lib/github/parser";
import {
  formatCompactNumber,
  formatRelativeTime,
  formatSize,
  getValidTimestamp,
} from "@/lib/github/utils";
import RepoInspectorDrawer from "./RepoInspectorDrawer";

type RepoFilter = "authored" | "forks" | "archived" | "all";
type SortKey = "impact" | "stars" | "pushed" | "forks" | "size";

export default function RepositorySection({
  repos,
  owner,
}: {
  repos: GitHubRepo[];
  owner: string;
}) {
  const [filter, setFilter] = useState<RepoFilter>("authored");
  const [languageFilter, setLanguageFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("impact");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [showAll, setShowAll] = useState(false);
  const [clonedId, setClonedId] = useState<number | null>(null);
  const [inspectTarget, setInspectTarget] = useState<{
    owner: string;
    repo: string;
    htmlUrl: string;
  } | null>(null);

  const counts = useMemo(() => {
    const authored = repos.filter((r) => !r.fork).length;
    const forks = repos.filter((r) => r.fork).length;
    const archived = repos.filter((r) => r.archived).length;
    return { authored, forks, archived, all: repos.length };
  }, [repos]);

  const availableLanguages = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      if (r.language) set.add(r.language);
    }
    return Array.from(set).sort();
  }, [repos]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repos
      .filter((r) => {
        if (filter === "authored" && r.fork) return false;
        if (filter === "forks" && !r.fork) return false;
        if (filter === "archived" && !r.archived) return false;
        if (languageFilter !== "all" && r.language !== languageFilter) return false;
        if (q) {
          const hay = `${r.name} ${r.description || ""} ${(r.topics || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "stars":
            return b.stargazers_count - a.stargazers_count;
          case "forks":
            return b.forks_count - a.forks_count;
          case "size":
            return b.size - a.size;
          case "pushed":
            return (
              getValidTimestamp(b.pushed_at || b.updated_at) -
              getValidTimestamp(a.pushed_at || a.updated_at)
            );
          case "impact":
          default:
            return scoreRepoImpact(b) - scoreRepoImpact(a);
        }
      });
  }, [repos, filter, languageFilter, sortBy, search]);

  const displayed = showAll ? filteredAndSorted : filteredAndSorted.slice(0, 9);

  const handleCopyClone = async (repo: GitHubRepo) => {
    try {
      await navigator.clipboard.writeText(`git clone ${repo.html_url}.git`);
      setClonedId(repo.id);
      setTimeout(() => setClonedId(null), 1800);
    } catch {
      // Ignore
    }
  };

  const tabs: Array<{ key: RepoFilter; label: string; count: number }> = [
    { key: "authored", label: "Authored", count: counts.authored },
    { key: "forks", label: "Forks", count: counts.forks },
    { key: "archived", label: "Archived", count: counts.archived },
    { key: "all", label: "All", count: counts.all },
  ];

  return (
    <section className="space-y-3">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Repositories
            </h2>
            <span className="text-xs text-[var(--ink-subtle)] font-mono tabular-nums">
              {displayed.length}/{filteredAndSorted.length}
            </span>
          </div>

          <div className="flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[11px] font-mono self-start sm:self-auto overflow-x-auto max-w-full">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setFilter(tab.key);
                  setShowAll(false);
                }}
                className={`px-2 py-0.5 rounded-[3px] whitespace-nowrap cursor-pointer ${
                  filter === tab.key
                    ? "bg-[var(--bg)] text-[var(--ink)] font-medium border border-[var(--border)]"
                    : "text-[var(--ink-subtle)] hover:text-[var(--ink)] border border-transparent"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name or topic…"
              className="w-full h-8 pl-8 pr-3 rounded border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)] placeholder:text-[var(--ink-subtle)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            aria-label="Filter by language"
            className="h-8 px-2.5 rounded border border-[var(--border)] bg-[var(--bg)] text-xs font-mono text-[var(--ink)] outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            <option value="all">All languages</option>
            {availableLanguages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort repositories"
            className="h-8 px-2.5 rounded border border-[var(--border)] bg-[var(--bg)] text-xs font-mono text-[var(--ink)] outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            <option value="impact">Sort: Impact score</option>
            <option value="stars">Sort: Stars</option>
            <option value="pushed">Sort: Recently pushed</option>
            <option value="forks">Sort: Forks</option>
            <option value="size">Sort: Size (KB)</option>
          </select>

          <div className="inline-flex rounded border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 ml-auto">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title="Table view"
              aria-label="Table view"
              className={`w-7 h-7 inline-flex items-center justify-center rounded-[3px] cursor-pointer ${
                viewMode === "table"
                  ? "bg-[var(--bg)] text-[var(--ink)] border border-[var(--border)]"
                  : "text-[var(--ink-subtle)] hover:text-[var(--ink)] border border-transparent"
              }`}
            >
              <List size={13} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid view"
              aria-label="Grid view"
              className={`w-7 h-7 inline-flex items-center justify-center rounded-[3px] cursor-pointer ${
                viewMode === "grid"
                  ? "bg-[var(--bg)] text-[var(--ink)] border border-[var(--border)]"
                  : "text-[var(--ink-subtle)] hover:text-[var(--ink)] border border-transparent"
              }`}
            >
              <LayoutGrid size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {displayed.length === 0 ? (
        <div className="spec-panel rounded-md p-8 text-center text-xs text-[var(--ink-subtle)]">
          No repositories match the current filters.
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayed.map((repo) => (
            <article
              key={repo.id}
              className="spec-panel rounded-md p-4 flex flex-col justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[13px] font-medium text-[var(--accent)] hover:underline underline-offset-2 truncate block"
                    >
                      {repo.name}
                    </a>
                    {(repo.fork || repo.archived) && (
                      <div className="flex items-center gap-1.5 mt-1">
                        {repo.fork && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--ink-subtle)]">
                            fork
                          </span>
                        )}
                        {repo.archived && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--ink-subtle)]">
                            archived
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 no-print">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectTarget({
                          owner: repo.full_name?.split("/")[0] || owner,
                          repo: repo.name,
                          htmlUrl: repo.html_url,
                        })
                      }
                      title="Inspect README and languages"
                      className="w-7 h-7 inline-flex items-center justify-center rounded text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      <BookOpen size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyClone(repo)}
                      title="Copy git clone command"
                      className="w-7 h-7 inline-flex items-center justify-center rounded text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      {clonedId === repo.id ? (
                        <Check size={13} className="text-[var(--positive)]" />
                      ) : (
                        <Terminal size={13} />
                      )}
                    </button>
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open on GitHub"
                      className="w-7 h-7 inline-flex items-center justify-center rounded text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                    >
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

                <p className="text-xs text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                  {repo.description || "—"}
                </p>

                {repo.topics && repo.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {repo.topics.slice(0, 3).map((topic) => (
                      <span
                        key={topic}
                        className="px-1.5 py-0.5 rounded bg-[var(--surface-muted)] font-mono text-[10px] text-[var(--ink-subtle)]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center gap-1">
                    <Star size={11} className="text-[var(--ink-subtle)]" />
                    {formatCompactNumber(repo.stargazers_count)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork size={11} className="text-[var(--ink-subtle)]" />
                    {formatCompactNumber(repo.forks_count)}
                  </span>
                  {repo.language && (
                    <span className="inline-flex items-center gap-1 truncate">
                      <span
                        className="w-2 h-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: getLanguageColor(repo.language) }}
                      />
                      <span className="truncate">{repo.language}</span>
                    </span>
                  )}
                </div>

                <span className="text-[10px] text-[var(--ink-subtle)] shrink-0">
                  {repo.pushed_at ? formatRelativeTime(repo.pushed_at) : "—"}
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="spec-panel rounded-md overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface-muted)]/60">
                <th className="py-2.5 px-4 font-medium">Repository</th>
                <th className="py-2.5 px-3 font-medium">Language</th>
                <th className="py-2.5 px-3 font-medium text-right">Stars</th>
                <th className="py-2.5 px-3 font-medium text-right">Forks</th>
                <th className="py-2.5 px-3 font-medium text-right">Size</th>
                <th className="py-2.5 px-3 font-medium">License</th>
                <th className="py-2.5 px-3 font-medium text-right">Pushed</th>
                <th className="py-2.5 px-4 font-medium text-right no-print">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {displayed.map((repo) => (
                <tr key={repo.id} className="hover:bg-[var(--surface-muted)]/40 transition-colors">
                  <td className="py-2.5 px-4 max-w-[260px]">
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono font-medium text-[var(--ink)] hover:text-[var(--accent)] truncate block"
                    >
                      {repo.name}
                    </a>
                    {repo.description && (
                      <div className="text-[11px] text-[var(--ink-subtle)] truncate mt-0.5">
                        {repo.description}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {repo.language ? (
                      <span className="inline-flex items-center gap-1.5 text-[var(--ink-muted)] font-mono text-[11px]">
                        <span
                          className="w-2 h-2 rounded-[2px]"
                          style={{ backgroundColor: getLanguageColor(repo.language) }}
                        />
                        {repo.language}
                      </span>
                    ) : (
                      <span className="text-[var(--ink-subtle)]">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--ink)]">
                    {repo.stargazers_count.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--ink-muted)]">
                    {repo.forks_count.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--ink-subtle)] whitespace-nowrap">
                    {formatSize(repo.size || 0)}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--ink-subtle)] whitespace-nowrap">
                    {repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION"
                      ? repo.license.spdx_id
                      : "—"}
                  </td>
                  <td
                    suppressHydrationWarning
                    className="py-2.5 px-3 text-right font-mono text-[11px] text-[var(--ink-subtle)] whitespace-nowrap"
                  >
                    {repo.pushed_at ? formatRelativeTime(repo.pushed_at) : "—"}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap no-print">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectTarget({
                          owner: repo.full_name?.split("/")[0] || owner,
                          repo: repo.name,
                          htmlUrl: repo.html_url,
                        })
                      }
                      className="font-mono text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      README
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filteredAndSorted.length > 9 && (
        <div className="pt-1 no-print">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="h-9 px-4 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] font-mono text-xs text-[var(--ink)] transition-colors cursor-pointer"
          >
            {showAll
              ? "Show fewer repositories"
              : `Show all ${filteredAndSorted.length} repositories`}
          </button>
        </div>
      )}

      <RepoInspectorDrawer
        target={inspectTarget}
        onClose={() => setInspectTarget(null)}
      />
    </section>
  );
}
