import type { MockAlert } from "@/lib/integrations/mocks/performance-fixture";

const SEVERITY_CHIP: Record<MockAlert["severity"], string> = {
  info: "border-white/10 text-ink-300",
  warning: "border-accent/50 text-accent",
  critical: "border-state-error/50 text-state-error-fg",
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function AlertItem({ alert }: { alert: MockAlert }) {
  return (
    <div className="bg-ink-950/80 backdrop-blur-sm p-5">
      <div className="flex flex-wrap items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
        <span className={`border px-2 py-px text-[0.65rem] tracking-[0.18em] ${SEVERITY_CHIP[alert.severity]}`}>
          {alert.severity}
        </span>
        <span>{alert.source}</span>
        <span className="h-px flex-1 bg-white/5" />
        <span className="tabular-nums text-ink-400">{relativeTime(alert.createdAt)}</span>
        {!alert.read && <span aria-label="unread" className="h-1.5 w-1.5 bg-accent" />}
      </div>
      <h4 className="mt-3 text-base font-semibold leading-snug text-ink-50">{alert.title}</h4>
      <p className="mt-1 max-w-3xl text-sm text-ink-300">{alert.body}</p>
    </div>
  );
}
