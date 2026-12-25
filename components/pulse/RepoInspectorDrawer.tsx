"use client";

import { useEffect, useState } from "react";
import {
  X,
  Star,
  GitFork,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  GitBranch,
  Globe,
  HardDrive,
} from "lucide-react";
import { RepoDetails } from "@/types/github";
import { formatRelativeTime, formatSize, safeExternalUrl } from "@/lib/github/utils";

export default function RepoInspectorDrawer({
  target,
  onClose,
}: {
  target: { owner: string; repo: string; htmlUrl: string } | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  if (!target) return null;

  return (
    <RepoInspectorDrawerInner
      key={`${target.owner}/${target.repo}`}
      target={target}
      onClose={onClose}
    />
  );
}

function RepoInspectorDrawerInner({
  target,
  onClose,
}: {
  target: { owner: string; repo: string; htmlUrl: string };
  onClose: () => void;
}) {
  const [data, setData] = useState<RepoDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedClone, setCopiedClone] = useState(false);

  useEffect(() => {
    let cancelled = false;

    fetch(
      `/api/repo/${encodeURIComponent(target.owner)}/${encodeURIComponent(target.repo)}`
    )
      .then(async (res) => {
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as {
            error?: string;
            reason?: string;
          } | null;
          throw new Error(
            payload?.error || `Unable to load repository details (HTTP ${res.status}).`
          );
        }
        return (await res.json()) as RepoDetails;
      })
      .then((json) => {
        if (!cancelled) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Request failed.");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [target.owner, target.repo]);

  const cloneUrl = `${target.htmlUrl}.git`;
  const homepageUrl = safeExternalUrl(data?.homepage);

  const handleCopyClone = async () => {
    try {
      await navigator.clipboard.writeText(`git clone ${cloneUrl}`);
      setCopiedClone(true);
      setTimeout(() => setCopiedClone(false), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${target.owner}/${target.repo}`}
    >
      <div
        className="w-full max-w-xl h-full bg-[var(--surface)] border-l border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-mono text-sm font-semibold text-[var(--ink)] truncate">
              {target.owner}/{target.repo}
            </h3>
            <div className="text-[11px] text-[var(--ink-subtle)]">
              Repository metadata & README
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={target.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded border border-[var(--border)] text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)]"
            >
              <span>GitHub</span>
              <ExternalLink size={12} />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 inline-flex items-center justify-center rounded border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Close inspector"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-[var(--ink-subtle)] py-8">
              <Loader2 size={15} className="animate-spin" />
              <span>Fetching repository metadata and README…</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded border border-[var(--border)] bg-[var(--surface-muted)] text-xs text-[var(--ink-muted)] flex items-start gap-2">
              <AlertCircle size={15} className="text-[var(--ink-subtle)] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {data && (
            <>
              <div className="space-y-3">
                {data.description && (
                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                    {data.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star size={12} className="text-[var(--ink-subtle)]" />
                    {data.stars.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <GitFork size={12} />
                    {data.forks.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitBranch size={12} />
                    {data.defaultBranch}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <HardDrive size={12} />
                    {formatSize(data.sizeKB)}
                  </span>
                  {data.license && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--positive-soft)] text-[var(--positive)]">
                      {data.license}
                    </span>
                  )}
                  <span suppressHydrationWarning>
                    Updated {formatRelativeTime(data.pushedAt)}
                  </span>
                </div>

                {homepageUrl && (
                  <a
                    href={homepageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--accent)] hover:underline underline-offset-4"
                  >
                    <Globe size={12} />
                    {homepageUrl.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
                  </a>
                )}

                {/* Clone command */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-[var(--border)] bg-[var(--surface-muted)] font-mono text-xs">
                  <span className="truncate text-[var(--ink)]">
                    git clone {cloneUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyClone}
                    className="inline-flex items-center gap-1 text-[var(--ink-muted)] hover:text-[var(--ink)] shrink-0 cursor-pointer"
                  >
                    {copiedClone ? (
                      <>
                        <Check size={12} className="text-[var(--positive)]" />
                        <span className="text-[var(--positive)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Exact language byte breakdown */}
              {data.languages.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
                  <div className="text-xs font-medium text-[var(--ink)]">
                    Code composition (bytes)
                  </div>
                  <div className="h-2 w-full rounded-[2px] overflow-hidden flex bg-[var(--surface-muted)]">
                    {data.languages.map((lang) => (
                      <div
                        key={lang.name}
                        style={{
                          width: `${lang.percentage}%`,
                          backgroundColor: lang.color,
                        }}
                        title={`${lang.name}: ${lang.percentage}%`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-[var(--ink-muted)]">
                    {data.languages.map((lang) => (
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
              )}

              {/* Topics */}
              {data.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {data.topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2 py-0.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] font-mono text-[11px] text-[var(--ink-muted)]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}

              {/* README excerpt */}
              <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--ink)]">
                    README preview (raw Markdown)
                  </span>
                  {data.readmeTruncated && (
                    <span className="font-mono text-[10px] text-[var(--ink-subtle)]">
                      Truncated
                    </span>
                  )}
                </div>
                {data.readmeExcerpt ? (
                  <pre className="p-4 rounded border border-[var(--border)] bg-[var(--bg)] font-mono text-[11.5px] leading-relaxed text-[var(--ink-muted)] whitespace-pre-wrap break-words overflow-x-auto max-h-[420px]">
                    {data.readmeExcerpt}
                  </pre>
                ) : (
                  <p className="text-xs text-[var(--ink-subtle)] italic">
                    No README file detected in the default branch.
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
