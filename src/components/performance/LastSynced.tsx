function relativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const m = Math.round(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function LastSynced({ at, prefix = "Last synced" }: { at: Date | null; prefix?: string }) {
  return (
    <span className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
      {at ? `${prefix} ${relativeTime(at)}` : "Never synced"}
    </span>
  );
}
