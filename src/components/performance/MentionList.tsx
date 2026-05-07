import type { MockMention } from "@/lib/integrations/mocks/performance-fixture";

const SENTIMENT_CHIP: Record<NonNullable<MockMention["sentiment"]>, string> = {
  positive: "border-state-success/40 text-state-success-fg",
  neutral: "border-white/10 text-ink-300",
  negative: "border-state-error/40 text-state-error-fg",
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

export function MentionList({ mentions, empty }: { mentions: MockMention[]; empty?: string }) {
  if (mentions.length === 0) {
    return (
      <div className="border border-white/5 bg-ink-950/60 p-6 text-sm text-ink-400">
        {empty ?? "No mentions in the selected period."}
      </div>
    );
  }

  return (
    <ul className="grid gap-px bg-white/5">
      {mentions.map((m) => (
        <li key={m.id} className="bg-ink-950/80 backdrop-blur-sm">
          <a
            href={m.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block p-5 transition hover:bg-ink-900/70"
          >
            <div className="flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
              <span>{m.domain}</span>
              <span className="h-px flex-1 bg-white/5" />
              <span className="tabular-nums text-ink-400">{relativeTime(m.publishedAt)}</span>
              {m.sentiment && (
                <span
                  className={`border px-2 py-px text-[0.65rem] tracking-[0.18em] ${SENTIMENT_CHIP[m.sentiment]}`}
                >
                  {m.sentiment}
                </span>
              )}
            </div>
            <h4 className="mt-3 text-base font-semibold leading-snug text-ink-50 transition group-hover:text-accent">
              {m.title}
            </h4>
            {m.snippet && (
              <p className="mt-1 line-clamp-2 max-w-3xl text-sm text-ink-300">{m.snippet}</p>
            )}
            <div className="mt-3 inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition group-hover:text-accent">
              Open source
              <span aria-hidden className="transition group-hover:translate-x-0.5">
                →
              </span>
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}
