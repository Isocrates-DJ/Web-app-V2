"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

interface IntegrationActionsProps {
  integrationId: string;
  // Disable manual sync if it's been too recent — server enforces too, but we can
  // surface the cool-down here.
  syncDisabled?: boolean;
}

export function IntegrationActions({ integrationId, syncDisabled }: IntegrationActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"sync" | "disconnect" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function call(action: "sync" | "disconnect") {
    setError(null);
    setBusy(action);
    try {
      const res = await fetch(`/api/integrations/${integrationId}/${action}`, { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? `${action} failed (${res.status})`);
      startTransition(() => router.refresh());
    } catch (e) {
      setError(e instanceof Error ? e.message : `${action} failed`);
    } finally {
      setBusy(null);
    }
  }

  const isPending = pending || busy !== null;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => call("sync")}
          disabled={isPending || syncDisabled}
          className="border border-white/10 bg-ink-950/60 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300 transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy === "sync" ? "Syncing…" : "Refresh"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (confirm("Disconnect this integration? Historical data will be retained.")) {
              void call("disconnect");
            }
          }}
          disabled={isPending}
          className="border border-white/10 bg-ink-950/60 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition hover:border-state-error/40 hover:text-state-error-fg disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy === "disconnect" ? "Disconnecting…" : "Disconnect"}
        </button>
      </div>
      {error && <span className="max-w-[16rem] text-right text-xs text-state-error-fg">{error}</span>}
    </div>
  );
}
