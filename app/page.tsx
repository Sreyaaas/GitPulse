import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/landing/Hero";
import SearchInput from "@/components/landing/SearchInput";
import Link from "next/link";

const ROUTES = [
  {
    route: "/pulse/:username",
    type: "Page",
    description: "Score breakdown, repo hygiene, language share (by count or KB), event cadence, README inspector.",
  },
  {
    route: "/compare?a=&b=",
    type: "Page",
    description: "Head-to-head comparison table, dual 5-axis score bars, language and topic overlap.",
  },
  {
    route: "/api/card/:username",
    type: "SVG",
    description: "Embeddable 640×220 README summary card. Accepts ?theme=light or ?theme=dark.",
  },
  {
    route: "/api/badge/:username",
    type: "SVG",
    description: "Compact shields-style score badge for profile READMEs. Accepts ?theme=light or ?theme=dark.",
  },
  {
    route: "/api/repo/:owner/:repo",
    type: "JSON",
    description: "Byte-level language shares, license, topics, and raw README excerpt for a repository.",
  },
];

const SCORING_WEIGHTS = [
  { axis: "Activity & Recency", max: 25, rule: "Most recent push date, event volume, 90-day active repo share." },
  { axis: "Original Impact", max: 25, rule: "Log-scaled stars (18) and forks received (7) on non-forked repos." },
  { axis: "Originality & Output", max: 20, rule: "Authored-to-fork ratio (10) and count of original repos (10)." },
  { axis: "Repo Hygiene", max: 15, rule: "Description coverage, SPDX licenses, topics, non-archived ratio." },
  { axis: "Community & Tenure", max: 15, rule: "Log-scaled followers (9) and account age up to 10 years (6)." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 space-y-12">
        <section>
          <Hero />
          <SearchInput />
        </section>

        {/* Reference tables: honest product documentation instead of marketing cards */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-[var(--border)]">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-sm font-semibold text-[var(--ink)]">Routes & SVG embeds</h2>
              <Link
                href="/pulse/sreyaaas"
                className="font-mono text-xs text-[var(--accent)] hover:underline underline-offset-4"
              >
                Sample: /pulse/sreyaaas
              </Link>
            </div>
            <div className="border border-[var(--border)] rounded-md overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--surface-muted)] border-b border-[var(--border)] text-[var(--ink-muted)]">
                    <th className="py-2 px-3 font-medium">Endpoint</th>
                    <th className="py-2 px-3 font-medium">Type</th>
                    <th className="py-2 px-3 font-medium">Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {ROUTES.map((r) => (
                    <tr key={r.route}>
                      <td className="py-2.5 px-3 font-mono text-[11.5px] text-[var(--ink)] whitespace-nowrap">
                        {r.route}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--ink-subtle)] whitespace-nowrap">
                        {r.type}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--ink-muted)] leading-relaxed">
                        {r.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--ink)]">Index scoring weights (100 pts)</h2>
            <div className="border border-[var(--border)] rounded-md overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--surface-muted)] border-b border-[var(--border)] text-[var(--ink-muted)]">
                    <th className="py-2 px-3 font-medium">Dimension</th>
                    <th className="py-2 px-3 font-medium text-right">Max</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {SCORING_WEIGHTS.map((row) => (
                    <tr key={row.axis}>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[var(--ink)]">{row.axis}</div>
                        <div className="text-[11px] text-[var(--ink-subtle)] mt-0.5 leading-snug">
                          {row.rule}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--ink)] align-top">
                        {row.max}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}