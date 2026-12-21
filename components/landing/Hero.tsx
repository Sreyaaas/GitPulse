export default function Hero() {
  return (
    <div className="space-y-2 max-w-2xl">
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] leading-tight text-[var(--ink)]">
        Inspect a GitHub profile
      </h1>
      <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
        Reads public repositories, events, licenses, and language sizes from GitHub&apos;s REST API.
        Enter a username, paste a profile URL, or type{" "}
        <code className="font-mono text-[12px] text-[var(--ink)] bg-[var(--surface-muted)] border border-[var(--border)] px-1 py-0.5 rounded">
          a vs b
        </code>{" "}
        to compare two accounts.
      </p>
    </div>
  );
}