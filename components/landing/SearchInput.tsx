"use client";

import React, { useState, useSyncExternalStore } from "react";
import { ArrowRight, GitCompareArrows, Loader2, Clock, X } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { parseGitHubInput } from "@/lib/github/utils";
import {
  clearRecentProfiles,
  getRecentProfiles,
  RecentProfileEntry,
} from "@/lib/storage";

const emptySubscribe = () => () => {};

const STARTER_PROFILES = [
  { name: "torvalds", role: "Linux / Git" },
  { name: "antfu", role: "Vue / Vite" },
  { name: "shadcn", role: "UI systems" },
  { name: "sindresorhus", role: "OSS tools" },
];

const SAMPLE_PAIRS = [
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

  const handleAnalyze = (raw?: string) => {
    const value = (raw ?? input).trim();
    if (!value) return;

    const parsed = parseGitHubInput(value);
    if (parsed.type === "invalid") {
      setError("Enter a valid GitHub handle, profile URL, or two handles like \"a vs b\".");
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

  const handleClearRecent = () => {
    clearRecentProfiles();
    setCleared(true);
  };

  return (
    <div className="w-full max-w-2xl space-y-5 mt-9">
      <form onSubmit={onSubmit} className="space-y-2">
        <label htmlFor="github-input" className="sr-only">
          GitHub username, profile URL, or comparison query
        </label>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex-1 flex items-center bg-[var(--surface)] border border-[var(--border-strong)] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)] rounded-md transition-colors">
            <span className="pl-3.5 pr-1 font-mono text-xs text-[var(--ink-subtle)] select-none shrink-0">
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
              className="w-full bg-transparent py-3 pr-3 text-sm font-mono text-[var(--ink)] placeholder:text-[var(--ink-subtle)] outline-none disabled:opacity-50"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 px-5 py-3 rounded-md text-sm font-medium transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Generating…</span>
              </>
            ) : parseGitHubInput(input).type === "compare" ? (
              <>
                <GitCompareArrows size={15} />
                <span>Compare</span>
              </>
            ) : (
              <>
                <span>Open dossier</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="text-xs text-[var(--accent)] font-medium" role="alert">
            {error}
          </p>
        )}
      </form>

      {/* Starter profiles + Compare pairs */}
      <div className="flex flex-col gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-subtle)] mr-1">
            Try
          </span>
          {STARTER_PROFILES.map((starter) => (
            <button
              key={starter.name}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setInput(starter.name);
                handleAnalyze(starter.name);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <span className="font-mono font-medium">@{starter.name}</span>
              <span className="text-[var(--ink-subtle)] hidden sm:inline">
                {starter.role}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-subtle)]">
          <span className="font-mono uppercase tracking-[0.08em]">Compare</span>
          {SAMPLE_PAIRS.map((pair) => (
            <Link
              key={`${pair.a}-${pair.b}`}
              href={`/compare?a=${pair.a}&b=${pair.b}`}
              className="inline-flex items-center gap-1 font-mono text-[var(--ink-muted)] hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors"
            >
              {pair.a} vs {pair.b}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent lookups from localStorage */}
      {recent.length > 0 && (
        <div className="pt-4 border-t border-[var(--border)]">
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              <Clock size={12} />
              Recent dossiers
            </span>
            <button
              type="button"
              onClick={handleClearRecent}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-subtle)] hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              <X size={11} />
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recent.map((item) => (
              <Link
                key={item.login}
                href={`/pulse/${encodeURIComponent(item.login)}`}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded border border-[var(--border)] bg-[var(--surface-muted)]/60 hover:bg-[var(--surface)] hover:border-[var(--border-strong)] transition-colors text-xs"
              >
                <span className="font-mono font-medium text-[var(--ink)]">
                  @{item.login}
                </span>
                {typeof item.score === "number" && (
                  <span className="font-mono text-[11px] text-[var(--ink-subtle)] tabular-nums">
                    {item.score}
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