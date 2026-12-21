"use client";

import Link from "next/link";
import { Search, GitCompareArrows } from "lucide-react";
import BrandMark from "@/components/shared/BrandMark";
import ThemeToggle from "@/components/shared/ThemeToggle";

export default function Navbar() {
  const openPalette = () => {
    window.dispatchEvent(new Event("gitpulse:open-command"));
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--bg)] no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark size={20} />
            <span className="font-semibold tracking-tight text-[14px] text-[var(--ink)]">
              GitPulse
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-5 text-[13px] text-[var(--ink-muted)]">
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 hover:text-[var(--ink)] transition-colors"
            >
              <GitCompareArrows size={13} strokeWidth={1.75} />
              <span>Compare</span>
            </Link>
            <a
              href="https://github.com/Sreyaaas/GitPulse"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--ink)] transition-colors"
            >
              GitHub
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openPalette}
            className="hidden sm:inline-flex items-center gap-2 h-8 px-2.5 rounded border border-[var(--border)] bg-[var(--surface-muted)] text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <Search size={13} />
            <span>Jump to user…</span>
            <kbd className="font-mono text-[10px] px-1 rounded bg-[var(--bg)] text-[var(--ink-muted)] border border-[var(--border)]">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/compare"
            className="sm:hidden w-8 h-8 inline-flex items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            aria-label="Compare developers"
          >
            <GitCompareArrows size={14} />
          </Link>

          <button
            type="button"
            onClick={openPalette}
            className="sm:hidden w-8 h-8 inline-flex items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            aria-label="Quick jump"
          >
            <Search size={14} />
          </button>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}