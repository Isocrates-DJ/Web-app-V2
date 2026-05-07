import { SectionHeader } from "@/components/performance/SectionHeader";
import { SourceTile } from "@/components/performance/SourceTile";
import { findIntegrationStatus } from "@/lib/integrations/mocks/performance-fixture";
import { INTEGRATIONS } from "@/lib/integrations/registry";

export default function ConnectionsPage() {
  const grouped = {
    website: INTEGRATIONS.filter((i) => i.category === "website"),
    search: INTEGRATIONS.filter((i) => i.category === "search"),
    social: INTEGRATIONS.filter((i) => i.category === "social"),
    reviews: INTEGRATIONS.filter((i) => i.category === "reviews"),
    mentions: INTEGRATIONS.filter((i) => i.category === "mentions"),
  };

  return (
    <div className="space-y-12">
      <SectionHeader
        code="07"
        label="Connections"
        description="One row per source. Connect, disconnect, and inspect last-sync state. Connect actions go live in Phase 2."
      />

      {(
        [
          ["Website", grouped.website],
          ["Search", grouped.search],
          ["Social", grouped.social],
          ["Reviews", grouped.reviews],
          ["Brand mentions", grouped.mentions],
        ] as const
      ).map(([title, list]) => (
        <section key={title}>
          <div className="mb-4 inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            <span className="h-1.5 w-1.5 bg-white/20" />
            {title}
          </div>
          <div className="grid gap-px bg-white/5 lg:grid-cols-2 xl:grid-cols-3">
            {list.map((meta) => {
              const s = findIntegrationStatus(meta.type);
              return (
                <SourceTile
                  key={meta.type}
                  meta={meta}
                  status={s.status}
                  lastSyncedAt={s.lastSyncedAt ? new Date(s.lastSyncedAt) : null}
                  lastSyncError={s.lastSyncError}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
