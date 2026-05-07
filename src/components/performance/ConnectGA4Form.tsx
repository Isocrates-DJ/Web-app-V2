"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ConnectGA4Form() {
  const router = useRouter();
  const [propertyId, setPropertyId] = useState("");
  const [serviceAccountJson, setServiceAccountJson] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/integrations/ga4/connect", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ propertyId, serviceAccountJson }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? `Connect failed (${res.status})`);
      router.push("/dashboard/performance/connections");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connect failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <label className="block text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
          Property ID
        </label>
        <input
          type="text"
          required
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          placeholder="123456789"
          className="mt-2 w-full border border-white/10 bg-ink-950/60 px-3 py-2 font-mono text-sm text-ink-100 outline-none transition focus:border-accent/40"
        />
        <p className="mt-2 text-xs text-ink-400">
          Numeric ID from your GA4 property (Admin → Property Settings).{" "}
          <span className="text-ink-500">Not the G-XXXX tracking ID.</span>
        </p>
      </div>

      <div>
        <label className="block text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
          Service-account JSON
        </label>
        <textarea
          required
          value={serviceAccountJson}
          onChange={(e) => setServiceAccountJson(e.target.value)}
          placeholder='{ "type": "service_account", "project_id": "...", ... }'
          rows={10}
          className="mt-2 w-full border border-white/10 bg-ink-950/60 px-3 py-2 font-mono text-xs text-ink-100 outline-none transition focus:border-accent/40"
        />
        <p className="mt-2 text-xs text-ink-400">
          Paste the full JSON key file. We encrypt it with AES-256-GCM before storage.
        </p>
      </div>

      <div className="border border-accent/30 bg-accent/5 p-4 text-xs text-ink-300">
        <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
          One more step
        </div>
        <p className="mt-2">
          After saving, add the service-account email (the <code className="text-ink-100">client_email</code> field
          from the JSON) as a <strong>Viewer</strong> on your GA4 property. Without this the first sync will fail.
        </p>
      </div>

      {error && (
        <div className="border border-state-error/30 bg-state-error/5 p-3 text-sm text-state-error-fg">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          disabled={pending}
          className="border border-white/10 bg-ink-950/60 px-4 py-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300 transition hover:border-white/20"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="bg-accent px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Connecting…" : "Connect →"}
        </button>
      </div>
    </form>
  );
}
