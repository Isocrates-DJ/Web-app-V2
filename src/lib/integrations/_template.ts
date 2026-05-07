// Template adapter. Real adapters (ga4.ts, meta.ts, ...) follow this exact shape.
// Phase 2 will replace each `notImplemented` body with a real provider call.

import type { Adapter, ConnectFinishResult, ConnectStartResult, SyncResult } from "./types";

function notImplemented(name: string): never {
  throw new Error(`[integrations/_template] ${name} not implemented`);
}

export const templateAdapter: Adapter = {
  type: "ga4", // placeholder; concrete adapters set their own IntegrationType
  category: "website",
  displayName: "Template Source",
  description: "Reference adapter — copy this file when adding a new integration.",
  authMethod: "oauth",
  defaultSyncIntervalMinutes: 360,
  docsUrl: "https://example.com/docs",

  // 1. UI clicks "Connect" → server hits startConnect → user is redirected to provider consent.
  async startConnect(_ctx): Promise<ConnectStartResult> {
    return notImplemented("startConnect");
  },

  // 2. Provider redirects back → callback route hits finishConnect → returns credentials to encrypt + store.
  async finishConnect(_ctx): Promise<ConnectFinishResult> {
    return notImplemented("finishConnect");
  },

  // 3. Cheap call (e.g. /me) used to confirm tokens still work without a full sync.
  async validate(_ctx) {
    return { ok: false, error: "not implemented" };
  },

  // 4. The hot path. Pull provider data for [since, until], normalize to MetricSnapshot rows.
  async sync(_ctx): Promise<SyncResult> {
    return { metrics: [], mentions: [] };
  },

  // 5. Revoke tokens with the provider where supported, then the runner deletes the row.
  async disconnect(_ctx) {
    /* no-op */
  },
};
