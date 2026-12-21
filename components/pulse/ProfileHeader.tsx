"use client";

import { GitHubUser, DeveloperInsights } from "@/types/github";
import Image from "next/image";
import { MapPin, Building2, Link as LinkIcon, AtSign } from "lucide-react";
import { safeExternalUrl } from "@/lib/github/utils";

export default function ProfileHeader({
  user,
  insights,
  isPartialRepoSample = false,
}: {
  user: GitHubUser;
  insights: DeveloperInsights;
  isPartialRepoSample?: boolean;
}) {
  const blogUrl = safeExternalUrl(user.blog);
  const lastActiveLabel =
    insights.lastActiveDaysAgo === null
      ? "No recent pushes"
      : insights.lastActiveDaysAgo === 0
      ? "Active today"
      : insights.lastActiveDaysAgo === 1
      ? "Active 1d ago"
      : `Active ${insights.lastActiveDaysAgo}d ago`;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-6">
      {/* Left: Profile Identity */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            <div className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-md border border-[var(--border-strong)] bg-[var(--surface-muted)] overflow-hidden shrink-0">
              <Image
                src={user.avatar_url}
                alt={user.login}
                fill
                sizes="72px"
                priority
                className="object-cover"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] leading-tight text-[var(--ink)]">
                  {user.name || user.login}
                </h1>
                <a
                  href={user.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-sm text-[var(--accent)] hover:underline underline-offset-4"
                >
                  @{user.login}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)]">
                <span>{user.type === "Organization" ? "Organization" : "Developer"}</span>
                <span className="text-[var(--border-strong)]">/</span>
                <span
                  className={
                    insights.isActiveCoder ? "text-[var(--positive)] font-medium" : ""
                  }
                >
                  {lastActiveLabel}
                </span>
                <span className="text-[var(--border-strong)]">/</span>
                <span className="font-mono text-[11.5px]">
                  Joined {insights.joinedYear} ({insights.tenureYears}y)
                </span>
                {user.hireable && (
                  <>
                    <span className="text-[var(--border-strong)]">/</span>
                    <span className="font-medium text-[var(--positive)]">
                      Hireable
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {user.bio && (
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-2xl">
              {user.bio}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--ink-muted)]">
          <span className="font-mono tabular-nums">
            <strong className="text-[var(--ink)] font-medium">
              {user.followers.toLocaleString()}
            </strong>{" "}
            followers ·{" "}
            <strong className="text-[var(--ink)] font-medium">
              {user.following.toLocaleString()}
            </strong>{" "}
            following
          </span>
          {user.company && (
            <span className="inline-flex items-center gap-1.5">
              <Building2 size={12} className="text-[var(--ink-subtle)]" />
              {user.company}
            </span>
          )}
          {user.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={12} className="text-[var(--ink-subtle)]" />
              {user.location}
            </span>
          )}
          {blogUrl && (
            <a
              href={blogUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline underline-offset-4"
            >
              <LinkIcon size={12} />
              {user.blog?.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
            </a>
          )}
          {user.twitter_username && (
            <a
              href={`https://x.com/${encodeURIComponent(user.twitter_username)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[var(--accent)]"
            >
              <AtSign size={12} className="text-[var(--ink-subtle)]" />
              {user.twitter_username}
            </a>
          )}
          {isPartialRepoSample && (
            <span className="font-mono text-[11px] text-[var(--ink-subtle)]">
              Sampled 200 of {user.public_repos} public repos
            </span>
          )}
        </div>
      </div>

      {/* Right: Transparent 5-Axis Index Table */}
      <div className="lg:col-span-5 spec-panel rounded-md overflow-hidden">
        <div className="px-4 py-2.5 bg-[var(--surface-muted)] border-b border-[var(--border)] flex items-center justify-between gap-4">
          <span className="text-xs font-semibold text-[var(--ink)]">
            Index score
          </span>
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-sm font-semibold text-[var(--ink)]">
              {insights.healthScore}
              <span className="text-[var(--ink-subtle)] font-normal">/100</span>
            </span>
            <span className="px-1.5 py-0.5 rounded border border-[var(--border-strong)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--accent)]">
              {insights.grade}
            </span>
          </div>
        </div>

        <div className="divide-y divide-[var(--border)]">
          {insights.scoreAxes.map((axis) => {
            const pct = axis.max > 0 ? Math.round((axis.score / axis.max) * 100) : 0;
            return (
              <div key={axis.key} className="px-4 py-2 space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink)]">{axis.label}</span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                    {axis.score}/{axis.max}
                  </span>
                </div>
                <div className="h-1 w-full bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ink)]"
                    style={{ width: `${Math.max(2, pct)}%` }}
                  />
                </div>
                <div className="text-[11px] text-[var(--ink-subtle)] leading-tight">
                  {axis.detail}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}