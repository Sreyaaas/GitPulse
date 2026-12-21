"use client";

import { ActivityRhythm as ActivityRhythmData } from "@/types/github";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ActivityRhythm({
  activity,
}: {
  activity: ActivityRhythmData;
}) {
  const maxDay = Math.max(1, ...activity.weekdayCounts);
  const maxHour = Math.max(1, ...activity.hourCounts);

  return (
    <section className="editorial-panel rounded-lg p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[var(--border)]">
        <div>
          <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--ink-subtle)]">
            Public Activity Cadence
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Derived strictly from{" "}
            <span className="font-mono text-[var(--ink)] font-medium">
              {activity.totalEventsAnalyzed}
            </span>{" "}
            recent public GitHub events
            {activity.spanDays ? ` spanning ~${activity.spanDays}d` : ""}.
          </p>
        </div>

        {(activity.peakWeekday || activity.peakHourUTC !== null) && (
          <div className="font-mono text-[11px] text-[var(--ink-muted)] flex items-center gap-3 shrink-0">
            {activity.peakWeekday && (
              <span>
                Peak day:{" "}
                <strong className="text-[var(--ink)]">{activity.peakWeekday}</strong>
              </span>
            )}
            {activity.peakHourUTC !== null && (
              <span>
                Peak UTC:{" "}
                <strong className="text-[var(--ink)]">
                  {String(activity.peakHourUTC).padStart(2, "0")}:00
                </strong>
              </span>
            )}
          </div>
        )}
      </div>

      {activity.totalEventsAnalyzed === 0 ? (
        <p className="text-sm text-[var(--ink-subtle)] py-6">
          No recent public events are exposed for this account (GitHub retains ~90 days of public events).
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Weekday distribution */}
          <div className="lg:col-span-5 space-y-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              By day of week (UTC)
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-4">
              {activity.weekdayCounts.map((count, idx) => {
                const isPeak = count === maxDay && count > 0;
                const heightPct = count > 0 ? Math.max(10, Math.round((count / maxDay) * 100)) : 3;
                return (
                  <div key={WEEKDAYS[idx]} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                    <span className="font-mono text-[10px] text-[var(--ink-subtle)] opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                      {count}
                    </span>
                    <div
                      title={`${WEEKDAYS[idx]}: ${count} events`}
                      className={`w-full rounded-[2px] transition-colors ${
                        isPeak
                          ? "bg-[var(--accent)]"
                          : count > 0
                          ? "bg-[var(--ink)]/80 group-hover:bg-[var(--ink)]"
                          : "bg-[var(--surface-muted)]"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="font-mono text-[10px] text-[var(--ink-subtle)]">
                      {WEEKDAYS[idx].slice(0, 2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 24h UTC rhythm */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                Hourly push & event rhythm (UTC)
              </span>
              <span className="font-mono text-[10px] text-[var(--ink-subtle)]">
                00 — 23
              </span>
            </div>
            <div className="grid grid-cols-24 gap-[3px] items-end h-28 pt-4">
              {activity.hourCounts.map((count, hour) => {
                const isPeak = count === maxHour && count > 0;
                const heightPct = count > 0 ? Math.max(10, Math.round((count / maxHour) * 100)) : 3;
                return (
                  <div
                    key={hour}
                    title={`${String(hour).padStart(2, "0")}:00 UTC — ${count} events`}
                    className="h-full flex flex-col justify-end group"
                  >
                    <div
                      className={`w-full rounded-[1px] transition-colors ${
                        isPeak
                          ? "bg-[var(--accent)]"
                          : count > 0
                          ? "bg-[var(--ink)]/70 group-hover:bg-[var(--ink)]"
                          : "bg-[var(--surface-muted)]"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between font-mono text-[10px] text-[var(--ink-subtle)] tabular-nums">
              <span>00</span>
              <span>06</span>
              <span>12</span>
              <span>18</span>
              <span>23</span>
            </div>
          </div>
        </div>
      )}

      {/* Event mix & Most active repos */}
      {activity.totalEventsAnalyzed > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[var(--border)]">
          <div className="space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              Event breakdown
            </div>
            <div className="space-y-2">
              {activity.eventMix.map((item) => (
                <div key={item.key} className="flex items-center gap-3 text-xs">
                  <span className="w-28 text-[var(--ink-muted)] shrink-0 truncate">
                    {item.label}
                  </span>
                  <div className="flex-1 h-1.5 rounded-[2px] bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--ink)] rounded-[2px]"
                      style={{ width: `${Math.max(3, item.percentage)}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-[var(--ink)] w-14 text-right tabular-nums shrink-0">
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              Most active repositories
            </div>
            <div className="divide-y divide-[var(--border)]">
              {activity.topActiveRepos.map((repo) => (
                <a
                  key={repo.name}
                  href={`https://github.com/${repo.name}`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-1.5 flex items-center justify-between gap-2 text-xs hover:text-[var(--accent)] transition-colors"
                >
                  <span className="font-mono truncate">{repo.name}</span>
                  <span className="font-mono text-[11px] text-[var(--ink-subtle)] shrink-0 tabular-nums">
                    {repo.events} ev{repo.commits > 0 ? ` · ${repo.commits} c` : ""}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
