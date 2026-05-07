import Link from "next/link";

import type { IntegrationMeta } from "@/lib/integrations/registry";
import type { IntegrationStatus } from "@/lib/integrations/types";
import { IntegrationActions } from "./IntegrationActions";
import { LastSynced } from "./LastSynced";
import { StatusDot } from "./StatusDot";

interface SourceTileProps {
  meta: IntegrationMeta;
  status: IntegrationStatus;
  lastSyncedAt: Date | null;
  lastSyncError: string | null;
  // When present, the tile renders Refresh/Disconnect buttons (live integration row).
  integrationId?: string;
  // True only for sources whose adapter is implemented (Phase 2 = ga4).
  adapterImplemented?: boolean;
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

export function SourceTile({
  meta,
  status,
  lastSyncedAt,
  lastSyncError,
  integrationId,
  adapterImplemented,
}: SourceTileProps) {
  const connected = status === "connected" || status === "error";
  const canConnect = adapterImplemented && !connected;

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
          {adapterImplemented ? "Live" : PHASE_LABEL[meta.phase]}
        </span>

        {connected && integrationId ? (
          <IntegrationActions integrationId={integrationId} />
        ) : canConnect ? (
          <Link
            href={`/dashboard/performance/connections/${meta.type}`}
            className="border border-accent/40 bg-accent/10 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-accent transition hover:bg-accent hover:text-ink-950"
          >
            Connect →
          </Link>
        ) : (
          <Link
            href={`/dashboard/performance/connections/${meta.type}`}
            className="border border-white/10 bg-ink-950/60 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500 transition hover:text-ink-300"
          >
            Details →
          </Link>
        )}
      </div>
    </div>
  );
}
