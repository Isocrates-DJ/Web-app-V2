import { SectionHeader } from "@/components/performance/SectionHeader";
import { SourceTile } from "@/components/performance/SourceTile";
import { isAdapterImplemented } from "@/lib/integrations/adapters";
import { findIntegrationStatus } from "@/lib/integrations/mocks/performance-fixture";
import { listIntegrations } from "@/lib/integrations/queries";
import { INTEGRATIONS } from "@/lib/integrations/registry";

export const dynamic = "force-dynamic";

export default async function ConnectionsPage() {
  // Pull live integrations for the active workspace. If no row exists for a
  // type yet, fall back to the mock status so the UI still feels populated
  // for first-time users.
  const live = await listIntegrations();
  const liveByType = new Map(live.map((i) => [i.type, i]));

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
        description="One row per source. Connect, disconnect, and inspect last-sync state. GA4 is wired up; remaining sources unlock through Phases 3–5."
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
              const liveRow = liveByType.get(meta.type);
              const mock = findIntegrationStatus(meta.type);
              const status = liveRow?.status ?? mock.status;
              const lastSyncedAt = liveRow?.lastSyncedAt ?? (mock.lastSyncedAt ? new Date(mock.lastSyncedAt) : null);
              const lastSyncError = liveRow?.lastSyncError ?? mock.lastSyncError;
              return (
                <SourceTile
                  key={meta.type}
                  meta={meta}
                  status={status}
                  lastSyncedAt={lastSyncedAt}
                  lastSyncError={lastSyncError}
                  integrationId={liveRow?.id}
                  adapterImplemented={isAdapterImplemented(meta.type)}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
