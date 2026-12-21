export default function Hero() {
  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-subtle)]">
        <span className="inline-block w-2 h-2 rounded-[2px] bg-[var(--accent)]" aria-hidden="true" />
        <span>Open-source developer dossier</span>
      </div>

      <h1 className="font-serif text-4xl sm:text-6xl lg:text-[64px] font-normal tracking-[-0.025em] leading-[1.05] text-[var(--ink)]">
        Read any GitHub profile like an engineering brief.
      </h1>

      <p className="text-base sm:text-lg text-[var(--ink-muted)] max-w-xl leading-relaxed font-normal">
        Paste a username, profile URL, or <code className="font-mono text-[0.9em] text-[var(--ink)] bg-[var(--surface-muted)] px-1.5 py-0.5 rounded">a vs b</code>. GitPulse turns public repositories and activity into a transparent, shareable dossier — with zero guesswork.
      </p>
    </div>
  );
}