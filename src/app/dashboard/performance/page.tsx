import { AlertItem } from "@/components/performance/AlertItem";
import { MentionList } from "@/components/performance/MentionList";
import { MetricCard } from "@/components/performance/MetricCard";
import { SectionHeader } from "@/components/performance/SectionHeader";
import { TrendChart } from "@/components/performance/TrendChart";
import {
  ALERTS,
  HEALTH_SCORE,
  HERO_METRICS,
  RECENT_MENTIONS,
  SESSIONS_TREND,
} from "@/lib/integrations/mocks/performance-fixture";
import { findIntegration, readDailySeries } from "@/lib/integrations/queries";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const ga4 = await findIntegration("ga4");
  const ga4Connected = ga4?.status === "connected";
  const liveSessions = ga4Connected ? await readDailySeries("sessions", 60) : null;
  const sessionsSeries = liveSessions ?? SESSIONS_TREND;
  // Health-score band drives the accent color treatment.
  // 80+ = ok, 60-79 = warn, <60 = critical.
  const scoreState =
    HEALTH_SCORE >= 80 ? "ok" : HEALTH_SCORE >= 60 ? "warn" : "critical";
  const scoreColor =
    scoreState === "ok"
      ? "bg-state-success"
      : scoreState === "warn"
      ? "bg-accent"
      : "bg-state-error";

  const unreadAlerts = ALERTS.filter((a) => !a.read);

  return (
    <div className="space-y-12">
      {/* ── Health score + hero metrics ────────────────────────────────── */}
      <section>
        <SectionHeader
          code="01"
          label="Overview"
          description="A composite read on visibility, engagement, and conversion across every connected source."
        />

        {/* Health score card spans the full width on mobile, sits inline on desktop */}
        <div className="mt-6 grid gap-px bg-white/5 lg:grid-cols-3">
          <div className="bg-ink-950/80 backdrop-blur-sm p-6 lg:col-span-1">
            <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
              H-00 · Business health
            </div>
            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-5xl font-semibold tracking-[-0.03em] text-ink-50 tabular-nums">
                {HEALTH_SCORE}
              </span>
              <span className="text-sm text-ink-400">/ 100</span>
            </div>
            <div className="mt-5 h-[3px] w-full overflow-hidden bg-white/5">
              <div
                className={`h-full transition-all ${scoreColor}`}
                style={{ width: `${HEALTH_SCORE}%` }}
              />
            </div>
            <p className="mt-5 max-w-sm text-xs text-ink-400">
              Composite of reach, engagement, traffic quality, and reputation. Phase&nbsp;6 wires the rules engine.
            </p>
          </div>

          {/* First two hero metrics share the row on desktop */}
          <div className="grid gap-px bg-white/5 lg:col-span-2 lg:grid-cols-2">
            {HERO_METRICS.slice(0, 2).map((m) => (
              <MetricCard
                key={m.key}
                code={m.code}
                label={m.label}
                value={m.value}
                unit={m.unit}
                deltaPct={m.deltaPct}
                higherIsBetter={m.higherIsBetter}
                trend={m.trend}
              />
            ))}
          </div>
        </div>

        {/* Remaining hero metrics in a 4-up grid */}
        <div className="mt-px grid gap-px bg-white/5 sm:grid-cols-2 lg:grid-cols-4">
          {HERO_METRICS.slice(2).map((m) => (
            <MetricCard
              key={m.key}
              code={m.code}
              label={m.label}
              value={m.value}
              unit={m.unit}
              deltaPct={m.deltaPct}
              higherIsBetter={m.higherIsBetter}
              trend={m.trend}
            />
          ))}
        </div>
      </section>

      {/* ── Sessions trend (Overview) ─────────────────────────────────── */}
      <section>
        <SectionHeader
          code="01.1"
          label="Sessions · last 60 days"
          description="Aggregate site sessions across every traffic source."
          right={
            <span className="text-[0.65rem] uppercase tracking-[0.22em] text-ink-500">
              {ga4Connected ? "GA4 · live" : "Mock data"}
            </span>
          }
        />
        <div className="mt-6 bg-ink-950/80 backdrop-blur-sm p-6">
          <TrendChart data={sessionsSeries} />
        </div>
      </section>

      {/* ── Recent alerts (teaser) ─────────────────────────────────────── */}
      <section>
        <SectionHeader
          code="01.2"
          label="Recent alerts"
          description={`${unreadAlerts.length} unread · auto-generated from sync deltas.`}
          right={
            <a
              href="/dashboard/performance/alerts"
              className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300 transition hover:text-accent"
            >
              All alerts →
            </a>
          }
        />
        <div className="mt-6 grid gap-px bg-white/5">
          {ALERTS.slice(0, 3).map((a) => (
            <AlertItem key={a.id} alert={a} />
          ))}
        </div>
      </section>

      {/* ── Recent mentions (teaser) ───────────────────────────────────── */}
      <section>
        <SectionHeader
          code="01.3"
          label="Latest brand mentions"
          right={
            <a
              href="/dashboard/performance/brand"
              className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300 transition hover:text-accent"
            >
              All mentions →
            </a>
          }
        />
        <div className="mt-6">
          <MentionList mentions={RECENT_MENTIONS.slice(0, 3)} />
        </div>
      </section>
    </div>
  );
}
