"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, GitCompareArrows } from "lucide-react";
import { cleanUsername, isValidGitHubUsername } from "@/lib/github/utils";

const PRESETS = [
  { a: "torvalds", b: "antfu" },
  { a: "shadcn", b: "leerob" },
  { a: "sindresorhus", b: "tj" },
];

export default function CompareForm({
  initialA = "",
  initialB = "",
}: {
  initialA?: string;
  initialB?: string;
}) {
  const [a, setA] = useState(initialA);
  const [b, setB] = useState(initialB);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const submit = (valA: string, valB: string) => {
    const cleanA = cleanUsername(valA);
    const cleanB = cleanUsername(valB);

    if (!isValidGitHubUsername(cleanA) || !isValidGitHubUsername(cleanB)) {
      setError("Enter two valid GitHub usernames or profile URLs.");
      return;
    }

    setError(null);
    router.push(
      `/compare?a=${encodeURIComponent(cleanA.toLowerCase())}&b=${encodeURIComponent(cleanB.toLowerCase())}`
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(a, b);
  };

  const handleSwap = () => {
    setA(b);
    setB(a);
    if (a.trim() && b.trim()) {
      submit(b, a);
    }
  };

  return (
    <div className="editorial-panel rounded-lg p-5 sm:p-6 space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="flex-1 flex items-center bg-[var(--bg)] border border-[var(--border-strong)] focus-within:border-[var(--accent)] rounded-md px-3">
            <span className="font-mono text-xs text-[var(--ink-subtle)] select-none mr-1">
              @
            </span>
            <input
              type="text"
              value={a}
              onChange={(e) => {
                setA(e.target.value);
                if (error) setError(null);
              }}
              placeholder="first username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="w-full py-2.5 bg-transparent font-mono text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSwap}
            title="Swap developers"
            aria-label="Swap developers"
            className="self-center w-9 h-9 inline-flex items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] cursor-pointer shrink-0"
          >
            <ArrowLeftRight size={14} />
          </button>

          <div className="flex-1 flex items-center bg-[var(--bg)] border border-[var(--border-strong)] focus-within:border-[var(--accent)] rounded-md px-3">
            <span className="font-mono text-xs text-[var(--ink-subtle)] select-none mr-1">
              @
            </span>
            <input
              type="text"
              value={b}
              onChange={(e) => {
                setB(e.target.value);
                if (error) setError(null);
              }}
              placeholder="second username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="w-full py-2.5 bg-transparent font-mono text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!a.trim() || !b.trim()}
            className="inline-flex items-center justify-center gap-2 h-[42px] px-5 rounded-md bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 text-sm font-medium transition-opacity disabled:opacity-40 cursor-pointer shrink-0"
          >
            <GitCompareArrows size={14} />
            <span>Compare</span>
          </button>
        </div>

        {error && (
          <p className="text-xs text-[var(--accent)] font-medium" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--ink-subtle)]">
        <span className="uppercase tracking-[0.08em]">Presets:</span>
        {PRESETS.map((preset) => (
          <button
            key={`${preset.a}-${preset.b}`}
            type="button"
            onClick={() => {
              setA(preset.a);
              setB(preset.b);
              submit(preset.a, preset.b);
            }}
            className="px-2 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-muted)]/60 hover:bg-[var(--surface)] hover:border-[var(--border-strong)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
          >
            {preset.a} vs {preset.b}
          </button>
        ))}
      </div>
    </div>
  );
}
