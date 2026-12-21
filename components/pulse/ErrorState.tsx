"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ArrowLeft, AlertTriangle, Clock } from "lucide-react";

interface ErrorStateProps {
  username: string;
  reason?: "not_found" | "rate_limited" | "network_error" | "invalid_username";
  message?: string;
  resetAt?: number;
}

export default function ErrorState({
  username,
  reason = "not_found",
  message,
  resetAt,
}: ErrorStateProps) {
  const isRateLimit = reason === "rate_limited";
  const resetText =
    resetAt && resetAt > Date.now()
      ? `${Math.max(1, Math.ceil((resetAt - Date.now()) / 60000))} min`
      : null;

  const title =
    reason === "rate_limited"
      ? "GitHub rate limit reached"
      : reason === "invalid_username"
      ? "Invalid GitHub username"
      : reason === "network_error"
      ? "Could not reach GitHub"
      : "Profile not found";

  const code =
    reason === "rate_limited"
      ? "HTTP 403 · RATE_LIMITED"
      : reason === "invalid_username"
      ? "INPUT · INVALID_HANDLE"
      : reason === "network_error"
      ? "UPSTREAM · NETWORK_ERROR"
      : "HTTP 404 · NOT_FOUND";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 flex flex-col justify-center py-20">
        <div className="editorial-panel rounded-lg p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--accent)]">
            {isRateLimit ? <Clock size={14} /> : <AlertTriangle size={14} />}
            <span>{code}</span>
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[var(--ink)] tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-lg">
              {message ||
                `We couldn't load a public GitHub profile for @${username}. Verify the handle exists and isn't private.`}
            </p>
            {isRateLimit && (
              <p className="text-xs text-[var(--ink-subtle)] font-mono pt-1">
                {resetText
                  ? `Anonymous quota resets in ~${resetText}. `
                  : ""}
                Tip: set a GITHUB_TOKEN environment variable on self-hosted deployments for 5,000 req/hr.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-[var(--ink)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <ArrowLeft size={14} />
              <span>Return to search</span>
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-md border border-[var(--border)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:border-[var(--border-strong)]"
            >
              Compare profiles
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}