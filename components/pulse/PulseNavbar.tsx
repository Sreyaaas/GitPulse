"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  GitCompareArrows,
  Check,
  Share2,
  ExternalLink,
  Printer,
} from "lucide-react";
import BrandMark from "@/components/shared/BrandMark";
import ThemeToggle from "@/components/shared/ThemeToggle";

export default function PulseNavbar({
  githubUrl,
  username,
}: {
  githubUrl: string;
  username: string;
}) {
  const [copied, setCopied] = useState(false);

  const openPalette = () => {
    window.dispatchEvent(new Event("gitpulse:open-command"));
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--bg)] no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 flex items-center justify-between gap-3">
        {/* Left: Back + Breadcrumb */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors shrink-0"
            title="Back to GitPulse"
          >
            <BrandMark size={20} />
            <span className="hidden sm:inline font-semibold text-sm tracking-tight text-[var(--ink)]">
              GitPulse
            </span>
          </Link>
          <span className="text-[var(--border-strong)] select-none">/</span>
          <span className="font-mono text-xs font-medium text-[var(--ink)] truncate max-w-[120px] sm:max-w-[200px]">
            @{username}
          </span>
          <Link
            href="/"
            className="hidden md:inline-flex items-center gap-1 ml-2 text-[11px] font-mono text-[var(--ink-subtle)] hover:text-[var(--ink)] transition-colors"
          >
            <ArrowLeft size={11} />
            Index
          </Link>
        </div>

        {/* Center/Right: Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={openPalette}
            className="hidden md:inline-flex items-center gap-2 h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <Search size={13} />
            <span>Switch…</span>
            <kbd className="font-mono text-[10px] px-1 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--ink-muted)] border border-[var(--border)]">
              ⌘K
            </kbd>
          </button>

          <Link
            href={`/compare?a=${encodeURIComponent(username)}`}
            title="Compare this developer with another"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors"
          >
            <GitCompareArrows size={13} />
            <span className="hidden sm:inline">Compare</span>
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            title="Print or save dossier as PDF"
            className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <Printer size={13} />
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Copy dossier link"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={13} className="text-[var(--positive)]" />
                <span className="hidden sm:inline text-[var(--positive)]">Copied</span>
              </>
            ) : (
              <>
                <Share2 size={13} />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>

          <ThemeToggle />

          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3 rounded-md bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 text-xs font-medium transition-opacity"
          >
            <span>GitHub</span>
            <ExternalLink size={11} />
          </a>
        </div>
      </div>
    </header>
  );
}