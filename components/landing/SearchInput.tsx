"use client";

import React, { useState, useSyncExternalStore } from "react";
import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { parseGitHubInput } from "@/lib/github/utils";
import {
  clearRecentProfiles,
  getRecentProfiles,
  RecentProfileEntry,
} from "@/lib/storage";

const emptySubscribe = () => () => {};

const QUICK_USERS = ["torvalds", "antfu", "shadcn", "sindresorhus"];
const QUICK_PAIRS = [
  { a: "torvalds", b: "antfu" },
  { a: "shadcn", b: "leerob" },
];

export default function SearchInput() {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [cleared, setCleared] = useState(false);
  const router = useRouter();

  const storedJson = useSyncExternalStore(
    emptySubscribe,
    () => JSON.stringify(getRecentProfiles()),
    () => "[]"
  );

  const recent: RecentProfileEntry[] = cleared ? [] : JSON.parse(storedJson);
  const parsedPreview = parseGitHubInput(input);

  const handleAnalyze = (raw?: string) => {
    const value = (raw ?? input).trim();
    if (!value) return;

    const parsed = parseGitHubInput(value);
    if (parsed.type === "invalid") {
      setError("Enter a valid GitHub handle, profile URL, or \"userA vs userB\".");
      return;
    }

    setError(null);
    setIsLoading(true);
    if (parsed.type === "compare") {
      router.push(
        `/compare?a=${encodeURIComponent(parsed.a)}&b=${encodeURIComponent(parsed.b)}`
      );
    } else {
      router.push(`/pulse/${encodeURIComponent(parsed.username)}`);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAnalyze();
  };

  return (
    <div className="w-full max-w-2xl space-y-5 mt-5">
      <form onSubmit={onSubmit} className="space-y-2">
        <label htmlFor="github-input" className="sr-only">
          GitHub username, URL, or comparison query
        </label>
        <div className="flex flex-col sm:flex-row items-stretch gap-2">
          <div className="flex-1 flex items-center bg-[var(--bg)] border border-[var(--border-strong)] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)] rounded">
            <span className="pl-3 pr-0.5 font-mono text-xs text-[var(--ink-subtle)] select-none shrink-0">
              github.com/
            </span>
            <input
              id="github-input"
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              disabled={isLoading}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck="false"
              placeholder="username or a vs b"
              className="w-full bg-transparent py-2.5 pr-3 text-sm font-mono text-[var(--ink)] placeholder:text-[var(--ink-subtle)] outline-none disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 px-4 py-2.5 rounded text-sm font-medium transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Loading…</span>
              </>
            ) : parsedPreview.type === "compare" ? (
              <span>Compare</span>
            ) : (
              <span>Inspect</span>
            )}
          </button>
        </div>

        {error && (
          <p className="text-xs text-[#b42318] dark:text-[#f87171]" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--ink-subtle)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Examples:</span>
          {QUICK_USERS.map((u) => (
            <button
              key={u}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setInput(u);
                handleAnalyze(u);
              }}
              className="font-mono text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              {u}
            </button>
          ))}
        </div>

        <span className="text-[var(--border-strong)] hidden sm:inline">|</span>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Compare:</span>
          {QUICK_PAIRS.map((pair) => (
            <Link
              key={`${pair.a}-${pair.b}`}
              href={`/compare?a=${pair.a}&b=${pair.b}`}
              className="font-mono text-[var(--ink-muted)] hover:text-[var(--accent)] hover:underline underline-offset-4"
            >
              {pair.a} vs {pair.b}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent lookups as compact table rows */}
      {recent.length > 0 && (
        <div className="pt-2">
          <div className="flex items-center justify-between mb-1.5">
            <h2 className="text-xs font-medium text-[var(--ink-muted)]">
              Recent lookups
            </h2>
            <button
              type="button"
              onClick={() => {
                clearRecentProfiles();
                setCleared(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X size={11} />
              Clear
            </button>
          </div>
          <div className="border border-[var(--border)] rounded-md overflow-hidden divide-y divide-[var(--border)]">
            {recent.map((item) => (
              <Link
                key={item.login}
                href={`/pulse/${encodeURIComponent(item.login)}`}
                className="flex items-center justify-between gap-4 px-3.5 py-2 text-xs hover:bg-[var(--surface-muted)] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-medium text-[var(--accent)]">
                    @{item.login}
                  </span>
                  {item.archetype && (
                    <span className="text-[var(--ink-subtle)] truncate hidden sm:inline">
                      {item.archetype}
                    </span>
                  )}
                </div>
                {typeof item.score === "number" && (
                  <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums shrink-0">
                    {item.score}/100 ({item.grade})
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}