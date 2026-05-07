"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

interface RefreshButtonProps {
  // Phase 1: simply re-renders RSCs. Phase 2: POST /api/integrations/[id]/sync
  // and then call router.refresh() once the runner reports complete.
  endpoint?: string;
  label?: string;
}

export function RefreshButton({ endpoint, label = "Refresh now" }: RefreshButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handle() {
    setError(null);
    if (endpoint) {
      try {
        const res = await fetch(endpoint, { method: "POST" });
        if (!res.ok) throw new Error(`Sync failed (${res.status})`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Sync failed");
        return;
      }
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handle}
        disabled={pending}
        className="inline-flex items-center gap-2 border border-white/10 bg-ink-950/60 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300 transition hover:border-accent/40 hover:text-accent disabled:cursor-wait disabled:opacity-60"
      >
        <span aria-hidden className={pending ? "animate-spin" : ""}>↻</span>
        {pending ? "Refreshing…" : label}
      </button>
      {error && <span className="text-xs text-state-error-fg">{error}</span>}
    </div>
  );
}
