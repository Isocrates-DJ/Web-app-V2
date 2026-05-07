import { LastSynced } from "@/components/performance/LastSynced";
import { PerformanceTabs } from "@/components/performance/PerformanceTabs";
import { RefreshButton } from "@/components/performance/RefreshButton";
import { mostRecentSyncAt } from "@/lib/integrations/mocks/performance-fixture";

// Wraps the seven Performance sections. Provides the tab nav + the global
// "last synced" strip. Strings are inline English for Phase 1; will be added
// to src/lib/i18n.ts during translation polish.
export default function PerformanceLayout({ children }: { children: React.ReactNode }) {
  const lastSync = mostRecentSyncAt();

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      {/* Page header */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            Dashboard · Performance
          </div>
          <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
            How your business reads, online.
          </h1>
          <p className="mt-2 max-w-2xl text-ink-300">
            One picture across every channel that matters: site, search, social, mentions, reviews. Updated automatically.
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 md:items-end">
          <LastSynced at={lastSync} />
          <RefreshButton />
        </div>
      </div>

      {/* Tab nav */}
      <div className="mt-10">
        <PerformanceTabs />
      </div>

      {/* Section content */}
      <div className="pt-8">{children}</div>
    </div>
  );
}
