export type ParsedInput =
  | { type: "user"; username: string }
  | { type: "compare"; a: string; b: string }
  | { type: "invalid" };

const GITHUB_USERNAME_REGEX = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export function cleanUsername(raw: string): string {
  let value = raw.trim();

  // Strip full GitHub URLs like https://github.com/torvalds/linux
  value = value.replace(/^https?:\/\/(?:www\.)?github\.com\//i, "");
  value = value.replace(/^github\.com\//i, "");

  // Drop leading @ and anything after first slash/query/hash
  value = value.replace(/^@+/, "");
  value = value.split(/[/?#]/)[0] ?? "";

  return value.trim();
}

export function isValidGitHubUsername(username: string): boolean {
  return GITHUB_USERNAME_REGEX.test(username);
}

export function parseGitHubInput(raw: string): ParsedInput {
  const trimmed = raw.trim();
  if (!trimmed) return { type: "invalid" };

  // Support "torvalds vs antfu", "torvalds vs. antfu", or "torvalds versus antfu"
  const compareMatch = trimmed.match(/^(.+?)\s+(?:vs\.?|versus)\s+(.+)$/i);
  if (compareMatch) {
    const a = cleanUsername(compareMatch[1]);
    const b = cleanUsername(compareMatch[2]);
    if (isValidGitHubUsername(a) && isValidGitHubUsername(b)) {
      return { type: "compare", a: a.toLowerCase(), b: b.toLowerCase() };
    }
    return { type: "invalid" };
  }

  const username = cleanUsername(trimmed);
  if (!isValidGitHubUsername(username)) {
    return { type: "invalid" };
  }

  return { type: "user", username: username.toLowerCase() };
}

export function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function getValidTimestamp(dateInput: string | null | undefined): number {
  if (!dateInput) return 0;
  const ts = new Date(dateInput).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

export function formatRelativeTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const ts = date.getTime();
  if (!Number.isFinite(ts)) return "—";
  const seconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));

  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;

  const days = Math.floor(seconds / 86400);
  if (days === 1) return "1d ago";
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;

  const years = Math.floor(days / 365.25);
  return `${years}y ago`;
}

export function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return n.toLocaleString("en-US");
}

export function formatSize(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / (1024 * 1024)).toFixed(1)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb.toLocaleString("en-US")} KB`;
}

export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}
