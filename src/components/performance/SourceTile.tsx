import type { IntegrationMeta } from "@/lib/integrations/registry";
import type { IntegrationStatus } from "@/lib/integrations/types";
import { LastSynced } from "./LastSynced";
import { StatusDot } from "./StatusDot";

interface SourceTileProps {
  meta: IntegrationMeta;
  status: IntegrationStatus;
  lastSyncedAt: Date | null;
  lastSyncError: string | null;
}

const STATUS_LABEL: Record<IntegrationStatus, string> = {
  connected: "Connected",
  disconnected: "Not connected",
  error: "Sync error",
  pending: "Authorizing",
};

const PHASE_LABEL: Record<IntegrationMeta["phase"], string> = {
  "phase-2": "Available · Phase 2",
  "phase-3": "Available · Phase 3",
  "phase-4": "Available · Phase 4",
  "phase-5": "Available · Phase 5",
};

export function SourceTile({ meta, status, lastSyncedAt, lastSyncError }: SourceTileProps) {
  return (
    <div className="bg-ink-950/80 backdrop-blur-sm p-6">
      <div className="flex items-center justify-between text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
        <span>{meta.category}</span>
        <span className="inline-flex items-center gap-2 text-ink-400">
          <StatusDot status={status} />
          {STATUS_LABEL[status]}
        </span>
      </div>

      <div className="mt-5">
        <h3 className="text-base font-semibold leading-tight tracking-tight text-ink-50">
          {meta.displayName}
        </h3>
        <p className="mt-1 max-w-prose text-sm text-ink-300">{meta.description}</p>
      </div>

      <div className="mt-5 flex flex-col gap-1 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
        <div className="flex items-center justify-between">
          <span>Auth</span>
          <span className="text-ink-300">{meta.authMethod.replace("_", " ")}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Sync interval</span>
          <span className="text-ink-300 tabular-nums">
            {Math.round(meta.defaultSyncIntervalMinutes / 60)}h
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Last sync</span>
          <LastSynced at={lastSyncedAt} prefix="" />
        </div>
        {meta.requiresApproval && (
          <div className="flex items-center justify-between">
            <span>Provider approval</span>
            <span className="text-ink-300">Required</span>
          </div>
        )}
      </div>

      {lastSyncError && (
        <p className="mt-4 border border-state-error/30 bg-state-error/5 p-3 text-xs text-state-error-fg">
          {lastSyncError}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-[0.65rem] font-medium uppercase tracking-[0.22em] text-ink-500">
          {PHASE_LABEL[meta.phase]}
        </span>
        <button
          type="button"
          disabled
          title="Connection flow lands in Phase 2"
          className="border border-white/10 bg-ink-950/60 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500 disabled:cursor-not-allowed"
        >
          {status === "connected" ? "Manage" : "Connect"} →
        </button>
      </div>
    </div>
  );
}
