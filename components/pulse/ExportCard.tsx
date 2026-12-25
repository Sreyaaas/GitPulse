"use client";

import { useState, useSyncExternalStore } from "react";
import { DeveloperInsights, GitHubUser, LanguageStat } from "@/types/github";
import { Copy, Check, Download, Printer } from "lucide-react";
import {
  buildJsonTelemetry,
  buildMarkdownBrief,
  buildPlainTextBrief,
} from "@/lib/github/export";

type ExportTab = "card" | "badge" | "markdown" | "text" | "json";

const emptySubscribe = () => () => {};
function useOrigin(): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ""
  );
}

export default function ExportCard({
  user,
  insights,
  languages,
}: {
  user: GitHubUser;
  insights: DeveloperInsights;
  languages: LanguageStat[];
}) {
  const [tab, setTab] = useState<ExportTab>("card");
  const [cardTheme, setCardTheme] = useState<"light" | "dark">("light");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const origin = useOrigin();

  const profilePath = `/pulse/${encodeURIComponent(user.login)}`;
  const profileUrl = origin ? `${origin}${profilePath}` : profilePath;
  const cardPath = `/api/card/${encodeURIComponent(user.login)}?theme=${cardTheme}`;
  const badgePath = `/api/badge/${encodeURIComponent(user.login)}?theme=${cardTheme}`;

  const cardMarkdown = `[![GitPulse Dossier](${origin ? `${origin}${cardPath}` : cardPath})](${profileUrl})`;
  const badgeMarkdown = `[![GitPulse Score](${origin ? `${origin}${badgePath}` : badgePath})](${profileUrl})`;
  const markdownBrief = buildMarkdownBrief(user, insights, languages, profileUrl);
  const textBrief = buildPlainTextBrief(user, insights, languages, profileUrl);
  const jsonTelemetry = buildJsonTelemetry(user, insights, languages);

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore
    }
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ key: ExportTab; label: string }> = [
    { key: "card", label: "README Card" },
    { key: "badge", label: "Badge" },
    { key: "markdown", label: "Markdown" },
    { key: "text", label: "Slack / Text" },
    { key: "json", label: "JSON" },
  ];

  const activeSnippet =
    tab === "card"
      ? cardMarkdown
      : tab === "badge"
      ? badgeMarkdown
      : tab === "markdown"
      ? markdownBrief
      : tab === "text"
      ? textBrief
      : jsonTelemetry;

  return (
    <section className="spec-panel rounded-md overflow-hidden no-print">
      <div className="px-5 py-3.5 bg-[var(--surface-muted)]/60 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Export & embed
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Live SVG card, badge, Markdown summary, JSON telemetry, or print stylesheet PDF.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] cursor-pointer self-start sm:self-auto"
        >
          <Printer size={13} />
          <span>Print / PDF</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="px-5 sm:px-6 pt-3 border-b border-[var(--border)] flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                tab === t.key
                  ? "border-[var(--accent)] text-[var(--ink)]"
                  : "border-transparent text-[var(--ink-subtle)] hover:text-[var(--ink)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(tab === "card" || tab === "badge") && (
          <div className="inline-flex rounded border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-[10px] font-mono mb-2 shrink-0">
            <button
              type="button"
              onClick={() => setCardTheme("light")}
              className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                cardTheme === "light"
                  ? "bg-[var(--surface)] text-[var(--ink)] font-medium"
                  : "text-[var(--ink-subtle)]"
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => setCardTheme("dark")}
              className={`px-2 py-0.5 rounded-[3px] cursor-pointer ${
                cardTheme === "dark"
                  ? "bg-[var(--surface)] text-[var(--ink)] font-medium"
                  : "text-[var(--ink-subtle)]"
              }`}
            >
              Dark
            </button>
          </div>
        )}
      </div>

      {/* Preview Body */}
      <div className="p-5 sm:p-6 space-y-4">
        {tab === "card" && (
          <div className="flex items-center justify-center p-4 sm:p-6 rounded-md border border-[var(--border)] bg-[var(--bg)] overflow-x-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cardPath}
              alt={`GitPulse README card for ${user.login}`}
              width={640}
              height={220}
              className="max-w-full h-auto"
            />
          </div>
        )}

        {tab === "badge" && (
          <div className="flex items-center justify-center p-8 rounded-md border border-[var(--border)] bg-[var(--bg)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={badgePath}
              alt={`GitPulse badge for ${user.login}`}
              height={24}
            />
          </div>
        )}

        <pre className="p-3.5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/60 font-mono text-[11.5px] leading-relaxed text-[var(--ink-muted)] overflow-x-auto max-h-56 whitespace-pre-wrap break-all">
          {activeSnippet}
        </pre>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => copyText(tab, activeSnippet)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[var(--ink)] text-[var(--bg)] hover:opacity-90 text-xs font-medium transition-opacity cursor-pointer"
          >
            {copiedKey === tab ? (
              <>
                <Check size={13} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span>Copy snippet</span>
              </>
            )}
          </button>

          {tab === "markdown" && (
            <button
              type="button"
              onClick={() =>
                downloadFile(`${user.login}-gitpulse.md`, markdownBrief, "text/markdown")
              }
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              <Download size={13} />
              <span>Download .md</span>
            </button>
          )}

          {tab === "json" && (
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  `${user.login}-gitpulse.json`,
                  jsonTelemetry,
                  "application/json"
                )
              }
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              <Download size={13} />
              <span>Download .json</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}