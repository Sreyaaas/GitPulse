export default function LoadingSequence() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-20 space-y-6 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-[var(--border)]">
        <div className="lg:col-span-7 space-y-4">
          <div className="h-3 w-40 rounded bg-[var(--surface-muted)]" />
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-lg bg-[var(--surface-muted)]" />
            <div className="space-y-2.5 flex-1">
              <div className="h-8 w-56 rounded bg-[var(--surface-muted)]" />
              <div className="h-3.5 w-72 max-w-full rounded bg-[var(--surface-muted)]" />
            </div>
          </div>
          <div className="h-4 w-4/5 rounded bg-[var(--surface-muted)]" />
        </div>
        <div className="lg:col-span-5 h-64 rounded-lg border border-[var(--border)] bg-[var(--surface)]" />
      </div>

      <div className="h-24 rounded-lg border border-[var(--border)] bg-[var(--surface)]" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 h-72 rounded-lg border border-[var(--border)] bg-[var(--surface)]" />
        <div className="lg:col-span-6 h-72 rounded-lg border border-[var(--border)] bg-[var(--surface)]" />
      </div>
    </div>
  );
}