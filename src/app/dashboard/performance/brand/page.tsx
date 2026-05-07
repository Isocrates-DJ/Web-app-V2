import { MentionList } from "@/components/performance/MentionList";
import { SectionHeader } from "@/components/performance/SectionHeader";
import { TrendChart } from "@/components/performance/TrendChart";
import {
  MENTIONS_TREND,
  RECENT_MENTIONS,
} from "@/lib/integrations/mocks/performance-fixture";

export const dynamic = "force-dynamic";

export default function BrandPage() {
  const total = RECENT_MENTIONS.length;
  const positive = RECENT_MENTIONS.filter((m) => m.sentiment === "positive").length;
  const neutral = RECENT_MENTIONS.filter((m) => m.sentiment === "neutral").length;
  const negative = RECENT_MENTIONS.filter((m) => m.sentiment === "negative").length;

  const breakdown = [
    { key: "positive" as const, label: "Positive", value: positive, color: "bg-state-success" },
    { key: "neutral" as const, label: "Neutral", value: neutral, color: "bg-white/15" },
    { key: "negative" as const, label: "Negative", value: negative, color: "bg-state-error" },
  ];

  return (
    <div className="space-y-12">
      <SectionHeader
        code="04"
        label="Brand presence"
        description="Mentions across the public web. Phase 1 source: Google News RSS (free, no key)."
      />

      {/* Top-level breakdown */}
      <div className="grid gap-px bg-white/5 lg:grid-cols-3">
        <div className="bg-ink-950/80 backdrop-blur-sm p-6 lg:col-span-1">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            B-01 · Mentions · last 30 days
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
              {total}
            </span>
            <span className="text-sm text-ink-400">mentions</span>
          </div>
          <div className="mt-6 space-y-3">
            {breakdown.map((b) => {
              const pct = total === 0 ? 0 : (b.value / total) * 100;
              return (
                <div key={b.key}>
                  <div className="flex items-center justify-between text-[0.7rem] uppercase tracking-[0.18em] text-ink-500">
                    <span>{b.label}</span>
                    <span className="tabular-nums text-ink-300">
                      {b.value} · {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-1 h-[3px] w-full overflow-hidden bg-white/5">
                    <div className={`h-full ${b.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-ink-950/80 backdrop-blur-sm p-6 lg:col-span-2">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            B-02 · Mention timeline
          </div>
          <div className="mt-5">
            <TrendChart data={MENTIONS_TREND} />
          </div>
        </div>
      </div>

      <section>
        <SectionHeader
          code="04.1"
          label="Recent mentions"
          description="Sorted by published date. Click through to source."
        />
        <div className="mt-6">
          <MentionList mentions={RECENT_MENTIONS} />
        </div>
      </section>
    </div>
  );
}
