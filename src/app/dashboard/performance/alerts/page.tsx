import { AlertItem } from "@/components/performance/AlertItem";
import { SectionHeader } from "@/components/performance/SectionHeader";
import { ALERTS } from "@/lib/integrations/mocks/performance-fixture";

export const dynamic = "force-dynamic";

export default function AlertsPage() {
  const unread = ALERTS.filter((a) => !a.read);
  const critical = ALERTS.filter((a) => a.severity === "critical").length;
  const warning = ALERTS.filter((a) => a.severity === "warning").length;

  return (
    <div className="space-y-10">
      <SectionHeader
        code="06"
        label="Alerts"
        description="Auto-generated insights from sync deltas. Phase 6 wires the rules engine; Phase 1 ships seeded examples."
      />

      <div className="grid gap-px bg-white/5 sm:grid-cols-3">
        <div className="bg-ink-950/80 p-5">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            A-01 · Unread
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-ink-50">
            {unread.length}
          </div>
        </div>
        <div className="bg-ink-950/80 p-5">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            A-02 · Critical
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-ink-50">
            {critical}
          </div>
        </div>
        <div className="bg-ink-950/80 p-5">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            A-03 · Warning
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-ink-50">
            {warning}
          </div>
        </div>
      </div>

      <section>
        <SectionHeader code="06.1" label="All alerts" />
        <div className="mt-6 grid gap-px bg-white/5">
          {ALERTS.map((a) => (
            <AlertItem key={a.id} alert={a} />
          ))}
        </div>
      </section>
    </div>
  );
}
