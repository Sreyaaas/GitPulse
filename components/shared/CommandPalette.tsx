"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Search,
  ArrowRight,
  GitCompareArrows,
  Sun,
  Moon,
  Clock,
  X,
  CornerDownLeft,
} from "lucide-react";
import { parseGitHubInput } from "@/lib/github/utils";
import { getRecentProfiles, RecentProfileEntry } from "@/lib/storage";

const QUICK_PROFILES = [
  { login: "torvalds", label: "Linux & Git" },
  { login: "antfu", label: "Vue & Vite tooling" },
  { login: "shadcn", label: "Design systems" },
  { login: "sindresorhus", label: "Open-source prolific" },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<RecentProfileEntry[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setRecent(getRecentProfiles());
        setQuery("");
        setOpen((prev) => !prev);
      } else if (e.key === "/" && !isTypingField && !open) {
        e.preventDefault();
        setRecent(getRecentProfiles());
        setQuery("");
        setOpen(true);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };

    const onCustomOpen = () => {
      setRecent(getRecentProfiles());
      setQuery("");
      setOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("gitpulse:open-command", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("gitpulse:open-command", onCustomOpen);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(id);
  }, [open]);

  if (!open) return null;

  const parsed = parseGitHubInput(query);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.type === "compare") {
      navigate(`/compare?a=${encodeURIComponent(parsed.a)}&b=${encodeURIComponent(parsed.b)}`);
    } else if (parsed.type === "user") {
      navigate(`/pulse/${encodeURIComponent(parsed.username)}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/45 backdrop-blur-[2px] no-print"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation"
    >
      <div
        className="w-full max-w-lg rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
          <Search size={16} className="text-[var(--ink-subtle)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to @user, paste GitHub URL, or type a vs b…"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
            aria-label="Close command palette"
          >
            <X size={14} />
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {query.trim().length > 0 && (
            <div>
              {parsed.type === "compare" ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/compare?a=${encodeURIComponent(parsed.a)}&b=${encodeURIComponent(parsed.b)}`
                    )
                  }
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-left text-sm bg-[var(--surface-muted)] text-[var(--ink)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <GitCompareArrows size={15} className="text-[var(--accent)]" />
                    <span>
                      Compare <strong className="font-mono">@{parsed.a}</strong> vs{" "}
                      <strong className="font-mono">@{parsed.b}</strong>
                    </span>
                  </span>
                  <CornerDownLeft size={13} className="text-[var(--ink-subtle)]" />
                </button>
              ) : parsed.type === "user" ? (
                <button
                  type="button"
                  onClick={() => navigate(`/pulse/${encodeURIComponent(parsed.username)}`)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-left text-sm bg-[var(--surface-muted)] text-[var(--ink)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <ArrowRight size={15} className="text-[var(--accent)]" />
                    <span>
                      Open dossier for <strong className="font-mono">@{parsed.username}</strong>
                    </span>
                  </span>
                  <CornerDownLeft size={13} className="text-[var(--ink-subtle)]" />
                </button>
              ) : (
                <p className="px-3 py-2 text-xs text-[var(--ink-subtle)]">
                  Enter a valid GitHub handle, URL, or <code className="font-mono">user1 vs user2</code>.
                </p>
              )}
            </div>
          )}

          {recent.length > 0 && (
            <div>
              <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                Recent
              </div>
              <div className="space-y-0.5">
                {recent.map((item) => (
                  <button
                    key={item.login}
                    type="button"
                    onClick={() => navigate(`/pulse/${encodeURIComponent(item.login)}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Clock size={13} className="text-[var(--ink-subtle)] shrink-0" />
                      <span className="font-mono text-xs font-medium">@{item.login}</span>
                      {item.name && (
                        <span className="text-xs text-[var(--ink-subtle)] truncate">
                          {item.name}
                        </span>
                      )}
                    </span>
                    {item.grade && (
                      <span className="font-mono text-[11px] text-[var(--ink-muted)] shrink-0">
                        {item.score} · {item.grade}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
              Specimens & Actions
            </div>
            <div className="space-y-0.5">
              {QUICK_PROFILES.map((item) => (
                <button
                  key={item.login}
                  type="button"
                  onClick={() => navigate(`/pulse/${item.login}`)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                  <span className="font-mono text-xs">@{item.login}</span>
                  <span className="text-xs text-[var(--ink-subtle)]">{item.label}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => navigate("/compare")}
                className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-medium">
                  <GitCompareArrows size={13} className="text-[var(--ink-subtle)]" />
                  Open Compare Workspace
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-subtle)]">/compare</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTheme(resolvedTheme === "dark" ? "light" : "dark");
                  setOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-medium">
                  {resolvedTheme === "dark" ? (
                    <Sun size={13} className="text-[var(--ink-subtle)]" />
                  ) : (
                    <Moon size={13} className="text-[var(--ink-subtle)]" />
                  )}
                  Toggle {resolvedTheme === "dark" ? "Light" : "Dark"} Theme
                </span>
                <span className="font-mono text-[10px] text-[var(--ink-subtle)]">appearance</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--border)] bg-[var(--surface-muted)]/60 text-[10px] font-mono text-[var(--ink-subtle)]">
          <span>Tip: type &ldquo;torvalds vs antfu&rdquo; to compare</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
