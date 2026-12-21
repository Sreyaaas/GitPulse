"use client";

import { GitHubUser, DeveloperInsights } from "@/types/github";
import Image from "next/image";
import {
  MapPin,
  Building2,
  Link as LinkIcon,
  Calendar,
  Users,
  CheckCircle2,
  AtSign,
} from "lucide-react";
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

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-[var(--border)]">
      {/* Left: Editorial Profile Identity */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-subtle)]">
            <span
              className={`w-2 h-2 rounded-full ${
                insights.isActiveCoder ? "bg-[var(--positive)]" : "bg-[var(--border-strong)]"
              }`}
              aria-hidden="true"
            />
            <span>
              {user.type === "Organization" ? "Organization Dossier" : "Developer Dossier"}
            </span>
            <span>·</span>
            <span>{insights.rhythm}</span>
          </div>

          <div className="flex items-start gap-4 sm:gap-5">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-muted)] overflow-hidden shrink-0">
              <Image
                src={user.avatar_url}
                alt={user.login}
                fill
                sizes="80px"
                priority
                className="object-cover"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.02em] leading-[1.1] text-[var(--ink)]">
                  {user.name || user.login}
                </h1>
                {user.hireable && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--positive)]/30 bg-[var(--positive-soft)] text-[var(--positive)] font-mono text-[10px] font-semibold uppercase tracking-[0.06em]">
                    <CheckCircle2 size={10} />
                    Open to hire
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[var(--ink-muted)]">
                <a
                  href={user.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--accent)] hover:underline underline-offset-4 font-medium"
                >
                  @{user.login}
                </a>
                <span className="text-[var(--border-strong)]">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar size={12} className="text-[var(--ink-subtle)]" />
                  Joined {insights.joinedYear} ({insights.tenureYears}y)
                </span>
                <span className="text-[var(--border-strong)]">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users size={12} className="text-[var(--ink-subtle)]" />
                  {user.followers.toLocaleString()} followers
                </span>
              </div>
            </div>
          </div>

          {user.bio && (
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed max-w-2xl">
              {user.bio}
            </p>
          )}
        </div>

        {/* Inline Verified Metadata */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--ink-muted)]">
          {user.company && (
            <span className="inline-flex items-center gap-1.5">
              <Building2 size={13} className="text-[var(--ink-subtle)]" />
              {user.company}
            </span>
          )}
          {user.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={13} className="text-[var(--ink-subtle)]" />
              {user.location}
            </span>
          )}
          {blogUrl && (
            <a
              href={blogUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors"
            >
              <LinkIcon size={13} className="text-[var(--ink-subtle)]" />
              {user.blog?.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
            </a>
          )}
          {user.twitter_username && (
            <a
              href={`https://x.com/${encodeURIComponent(user.twitter_username)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--accent)] transition-colors"
            >
              <AtSign size={13} className="text-[var(--ink-subtle)]" />
              {user.twitter_username}
            </a>
          )}
          {isPartialRepoSample && (
            <span className="font-mono text-[11px] text-[var(--ink-subtle)]">
              Sampled top 200 of {user.public_repos} public repos
            </span>
          )}
        </div>
      </div>

      {/* Right: Transparent 5-Axis Score Ledger */}
      <div className="lg:col-span-5 editorial-panel rounded-lg p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--border)]">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-subtle)] mb-1">
              GitPulse Index
            </div>
            <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
              <span className="text-3xl font-bold text-[var(--ink)] tracking-tight">
                {insights.healthScore}
              </span>
              <span className="text-xs text-[var(--ink-subtle)]">/ 100</span>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-flex items-center justify-center min-w-[44px] h-9 px-2.5 rounded bg-[var(--accent)] text-white font-mono text-base font-bold">
              {insights.grade}
            </span>
            <div className="font-mono text-[10px] text-[var(--ink-subtle)] mt-1">
              Weighted sum
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {insights.scoreAxes.map((axis) => {
            const pct = axis.max > 0 ? Math.round((axis.score / axis.max) * 100) : 0;
            return (
              <div key={axis.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink)]">{axis.label}</span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                    {axis.score}
                    <span className="text-[var(--ink-subtle)]">/{axis.max}</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-[2px] bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className={`h-full rounded-[2px] transition-all duration-500 ${
                      axis.key === "activity" ? "bg-[var(--accent)]" : "bg-[var(--ink)]"
                    }`}
                    style={{ width: `${Math.max(2, pct)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[var(--ink-subtle)] leading-tight">
                  {axis.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}