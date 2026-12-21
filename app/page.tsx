import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/landing/Hero";
import SearchInput from "@/components/landing/SearchInput";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const LEDGER_ITEMS = [
  {
    index: "01",
    title: "Transparent 5-axis index",
    detail:
      "Every point is accounted for across Activity, Original Impact, Originality, Repo Hygiene, and Community Tenure. No opaque AI scores.",
  },
  {
    index: "02",
    title: "Honest cadence & hygiene",
    detail:
      "Real weekday and UTC hour distributions from public events, paired with license coverage, description quality, and topic tagging audits.",
  },
  {
    index: "03",
    title: "Interactive repository explorer",
    detail:
      "Filter authored vs forked vs archived repos, toggle grid or table view, sort by weighted impact, and inspect live README excerpts inline.",
  },
  {
    index: "04",
    title: "Compare & embed anywhere",
    detail:
      "Stack two engineers side by side at /compare, export clean Markdown or printable PDFs, and embed live SVG cards directly in a GitHub README.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-20">
        <Hero />
        <SearchInput />

        {/* Editorial Capabilities Ledger */}
        <section
          className="mt-20 sm:mt-28 border-t border-[var(--border)] pt-10"
          aria-labelledby="capabilities-heading"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-8">
            <h2
              id="capabilities-heading"
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-subtle)]"
            >
              What&apos;s inside each dossier
            </h2>
            <Link
              href="/pulse/sreyaaas"
              className="inline-flex items-center gap-1 text-xs font-mono text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors"
            >
              <span>View live example (@sreyaaas)</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--border)]">
            {LEDGER_ITEMS.map((item, idx) => (
              <div
                key={item.index}
                className={`py-7 ${
                  idx % 2 === 0 ? "md:pr-10 md:border-r md:border-[var(--border)]" : "md:pl-10"
                } border-b border-[var(--border)] flex gap-5`}
              >
                <span className="font-mono text-xs text-[var(--accent)] font-semibold pt-0.5 tabular-nums shrink-0">
                  {item.index}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-[15px] font-semibold text-[var(--ink)] tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}