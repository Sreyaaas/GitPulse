"use client";

import { useState } from "react";
import { GitHubEvent } from "@/types/github";
import {
  GitCommit,
  GitPullRequest,
  CircleDot,
  MessageSquare,
  Tag,
  GitBranch,
  Star,
  GitFork,
} from "lucide-react";
import { formatRelativeTime, safeExternalUrl } from "@/lib/github/utils";

type EventFilter = "all" | "push" | "pr" | "issue" | "other";

function classifyEvent(type: string): EventFilter {
  if (type === "PushEvent") return "push";
  if (
    type === "PullRequestEvent" ||
    type === "PullRequestReviewEvent" ||
    type === "PullRequestReviewCommentEvent"
  ) {
    return "pr";
  }
  if (type === "IssuesEvent" || type === "IssueCommentEvent") return "issue";
  return "other";
}

export default function RecentActivity({ events }: { events: GitHubEvent[] }) {
  const [filter, setFilter] = useState<EventFilter>("all");

  if (!events || events.length === 0) return null;

  const filtered = events.filter((e) => filter === "all" || classifyEvent(e.type) === filter);
  const shown = filtered.slice(0, 12);

  const tabs: Array<{ key: EventFilter; label: string }> = [
    { key: "all", label: "All" },
    { key: "push", label: "Pushes" },
    { key: "pr", label: "PRs" },
    { key: "issue", label: "Issues" },
    { key: "other", label: "Other" },
  ];

  return (
    <section className="spec-panel rounded-md overflow-hidden">
      <div className="px-5 py-3 bg-[var(--surface-muted)]/60 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[var(--ink)]">Recent events</h2>

        <div className="inline-flex rounded border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[11px] font-mono self-start sm:self-auto no-print">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                filter === tab.key
                  ? "bg-[var(--bg)] text-[var(--ink)] font-medium border border-[var(--border)]"
                  : "text-[var(--ink-subtle)] hover:text-[var(--ink)] border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="p-6 text-xs text-[var(--ink-subtle)]">
          No events in this category within the latest public window.
        </p>
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {shown.map((event) => {
            const repoName = event.repo?.name || "unknown";
            const repoUrl = safeExternalUrl(`https://github.com/${repoName}`) || "https://github.com";
            const timeAgo = formatRelativeTime(event.created_at);

            if (event.type === "PushEvent") {
              const commitsLen = event.payload?.commits?.length ?? 0;
              const payloadSize = event.payload?.size ?? 0;
              const count = commitsLen > 0 ? commitsLen : payloadSize > 0 ? payloadSize : 1;
              const firstCommit = event.payload?.commits?.[0];
              const commitSha = typeof firstCommit?.sha === "string" ? firstCommit.sha.slice(0, 7) : null;
              const commitMsg =
                typeof firstCommit?.message === "string"
                  ? firstCommit.message.split("\n")[0]
                  : null;

              return (
                <div key={event.id} className="px-5 sm:px-6 py-3 flex items-start gap-3 text-xs">
                  <GitCommit size={14} className="text-[var(--ink-subtle)] mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[var(--ink)] truncate">
                        Pushed <strong className="font-mono">{count}</strong>{" "}
                        {count === 1 ? "commit" : "commits"} to{" "}
                        <a
                          href={repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono font-medium hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-2"
                        >
                          {repoName}
                        </a>
                      </span>
                      <span
                        suppressHydrationWarning
                        className="font-mono text-[10px] text-[var(--ink-subtle)] shrink-0"
                      >
                        {timeAgo}
                      </span>
                    </div>
                    {(commitSha || commitMsg) && (
                      <div className="flex items-center gap-2 mt-1 font-mono text-[11px] text-[var(--ink-muted)] truncate">
                        {commitSha && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-muted)] text-[10px] text-[var(--ink-subtle)] shrink-0">
                            {commitSha}
                          </span>
                        )}
                        {commitMsg && <span className="truncate">{commitMsg}</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            if (event.type === "PullRequestEvent") {
              const action = event.payload?.pull_request?.merged
                ? "merged"
                : event.payload?.action || "updated";
              const prUrl = safeExternalUrl(event.payload?.pull_request?.html_url) || repoUrl;
              const title = event.payload?.pull_request?.title || "Pull request";
              return (
                <div key={event.id} className="px-5 sm:px-6 py-3 flex items-start gap-3 text-xs">
                  <GitPullRequest
                    size={14}
                    className={`mt-0.5 shrink-0 ${
                      action === "merged" ? "text-[var(--positive)]" : "text-[var(--ink-muted)]"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[var(--ink)] truncate">
                        <span className="capitalize">{action}</span> PR in{" "}
                        <a
                          href={prUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono font-medium hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-2"
                        >
                          {repoName}
                        </a>
                      </span>
                      <span
                        suppressHydrationWarning
                        className="font-mono text-[10px] text-[var(--ink-subtle)] shrink-0"
                      >
                        {timeAgo}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">{title}</p>
                  </div>
                </div>
              );
            }

            if (event.type === "IssuesEvent" || event.type === "IssueCommentEvent") {
              const issueUrl = safeExternalUrl(event.payload?.issue?.html_url) || repoUrl;
              const title = event.payload?.issue?.title || "Issue discussion";
              const label =
                event.type === "IssueCommentEvent"
                  ? "Commented on issue in"
                  : `${(event.payload?.action || "updated").replace(/^./, (c) => c.toUpperCase())} issue in`;
              return (
                <div key={event.id} className="px-5 sm:px-6 py-3 flex items-start gap-3 text-xs">
                  {event.type === "IssueCommentEvent" ? (
                    <MessageSquare size={14} className="text-[var(--ink-subtle)] mt-0.5 shrink-0" />
                  ) : (
                    <CircleDot size={14} className="text-[var(--ink-subtle)] mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[var(--ink)] truncate">
                        {label}{" "}
                        <a
                          href={issueUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono font-medium hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-2"
                        >
                          {repoName}
                        </a>
                      </span>
                      <span
                        suppressHydrationWarning
                        className="font-mono text-[10px] text-[var(--ink-subtle)] shrink-0"
                      >
                        {timeAgo}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">{title}</p>
                  </div>
                </div>
              );
            }

            if (event.type === "ReleaseEvent") {
              const tag = event.payload?.release?.tag_name || "release";
              const releaseUrl = safeExternalUrl(event.payload?.release?.html_url) || repoUrl;
              return (
                <div key={event.id} className="px-5 sm:px-6 py-3 flex items-start gap-3 text-xs">
                  <Tag size={14} className="text-[var(--positive)] mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1 flex items-baseline justify-between gap-3">
                    <span className="text-[var(--ink)] truncate">
                      Released <code className="font-mono font-semibold">{tag}</code> in{" "}
                      <a
                        href={releaseUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono hover:text-[var(--accent)]"
                      >
                        {repoName}
                      </a>
                    </span>
                    <span
                      suppressHydrationWarning
                      className="font-mono text-[10px] text-[var(--ink-subtle)] shrink-0"
                    >
                      {timeAgo}
                    </span>
                  </div>
                </div>
              );
            }

            const Icon =
              event.type === "CreateEvent"
                ? GitBranch
                : event.type === "WatchEvent"
                ? Star
                : event.type === "ForkEvent"
                ? GitFork
                : CircleDot;

            const actionText =
              event.type === "CreateEvent"
                ? `Created ${event.payload?.ref_type || "ref"}${event.payload?.ref ? ` ${event.payload.ref}` : ""} in`
                : event.type === "WatchEvent"
                ? "Starred"
                : event.type === "ForkEvent"
                ? "Forked"
                : event.type.replace(/Event$/, "") + " on";

            return (
              <div key={event.id} className="px-5 sm:px-6 py-3 flex items-start gap-3 text-xs">
                <Icon size={14} className="text-[var(--ink-subtle)] mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1 flex items-baseline justify-between gap-3">
                  <span className="text-[var(--ink-muted)] truncate">
                    {actionText}{" "}
                    <a
                      href={repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[var(--ink)] hover:text-[var(--accent)]"
                    >
                      {repoName}
                    </a>
                  </span>
                  <span
                    suppressHydrationWarning
                    className="font-mono text-[10px] text-[var(--ink-subtle)] shrink-0"
                  >
                    {timeAgo}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
