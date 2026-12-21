import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full border-t border-[var(--border)] mt-auto no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
        <div className="font-mono text-[11px]">
          GitPulse · Public GitHub REST API v3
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
            Source
          </a>
          <a
            href="https://sreyassai.online"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--ink)] transition-colors"
          >
            Sreyas Sai
          </a>
        </div>
      </div>
    </footer>
  );
}
