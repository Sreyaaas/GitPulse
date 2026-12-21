import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full border-t border-[var(--border)] mt-auto no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--ink-subtle)]">
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className="text-[var(--ink)] font-semibold">GitPulse</span>
          <span>·</span>
          <span>Public GitHub REST data only</span>
        </div>

        <div className="flex items-center gap-5">
          <Link href="/compare" className="hover:text-[var(--ink)] transition-colors">
            Compare
          </Link>
          <a
            href="https://github.com/Sreyaaas/GitPulse"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--ink)] transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://sreyassai.online"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--ink)] transition-colors underline decoration-[var(--border-strong)] underline-offset-4"
          >
            Built by Sreyas Sai
          </a>
        </div>
      </div>
    </footer>
  );
}
