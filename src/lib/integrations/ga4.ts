// GA4 adapter — service-account model.
//
// User flow (Phase 2):
//   1. User pastes a Google Cloud service-account JSON key + GA4 property ID
//      in the Connections UI.
//   2. We encrypt the JSON in `Integration.credentialsEncrypted` and store the
//      property ID under `settings.propertyId`.
//   3. The user adds the service account email (the `client_email` field of the
//      JSON) as a Viewer on their GA4 property in Google Analytics admin.
//   4. The runner calls `sync` on a schedule. We use the BetaAnalyticsDataClient
//      to run reports and normalize the rows.
//
// Why service-account, not OAuth: the client controls what the SA can read by
// adding it to their own GA4 property. No consent-screen approval, no token
// refresh, no per-user quotas. Simpler to ship; matches the agency model where
// Eleviq operates *on behalf of* a client account they already own.
//
// Docs: https://developers.google.com/analytics/devguides/reporting/data/v1

import { BetaAnalyticsDataClient } from "@google-analytics/data";

import type {
  Adapter,
  ConnectFinishContext,
  ConnectFinishResult,
  ConnectStartContext,
  ConnectStartResult,
  NormalizedMetric,
  SyncContext,
  SyncResult,
} from "./types";

interface GA4Credentials {
  // Full service-account JSON, parsed. Has fields like `client_email`, `private_key`.
  serviceAccount: Record<string, unknown>;
}

interface GA4Settings {
  // GA4 property ID, e.g. "123456789". NOT the GA tracking ID (G-XXXX).
  propertyId: string;
}

function readCreds(ctx: SyncContext): GA4Credentials {
  if (!ctx.credentials || typeof ctx.credentials !== "object") {
    throw new Error("GA4: missing credentials");
  }
  const sa = (ctx.credentials as { serviceAccount?: unknown }).serviceAccount;
  if (!sa || typeof sa !== "object") {
    throw new Error("GA4: credentials.serviceAccount is missing");
  }
  return { serviceAccount: sa as Record<string, unknown> };
}

function readSettings(ctx: SyncContext): GA4Settings {
  const propertyId = (ctx.settings as { propertyId?: unknown }).propertyId;
  if (typeof propertyId !== "string" || propertyId.length === 0) {
    throw new Error("GA4: settings.propertyId is missing");
  }
  return { propertyId };
}

function buildClient(creds: GA4Credentials): BetaAnalyticsDataClient {
  // The Google client accepts a parsed key via `credentials`. Casting because
  // Google's typings on this option are loose.
  return new BetaAnalyticsDataClient({
    credentials: creds.serviceAccount as { client_email?: string; private_key?: string },
  });
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function toFloat(v: string | undefined | null): number {
  if (v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export const ga4Adapter: Adapter = {
  type: "ga4",
  category: "website",
  displayName: "Google Analytics 4",
  description: "Sessions, users, top pages, traffic sources, and conversions.",
  authMethod: "service_account",
  defaultSyncIntervalMinutes: 360,
  docsUrl: "https://developers.google.com/analytics/devguides/reporting/data/v1",

  // GA4 has no consent flow on our side — the user pastes a service-account key.
  async startConnect(_ctx: ConnectStartContext): Promise<ConnectStartResult> {
    return {};
  },

  // The form posts { serviceAccountJson, propertyId }. We validate and return
  // structured credentials + settings for the route handler to encrypt and persist.
  async finishConnect(ctx: ConnectFinishContext): Promise<ConnectFinishResult> {
    const json = ctx.payload.serviceAccountJson;
    const propertyId = ctx.payload.propertyId;
    if (typeof json !== "string" || typeof propertyId !== "string") {
      throw new Error("GA4: serviceAccountJson and propertyId are required");
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error("GA4: serviceAccountJson is not valid JSON");
    }
    if (typeof parsed.client_email !== "string" || typeof parsed.private_key !== "string") {
      throw new Error("GA4: service account JSON missing client_email/private_key");
    }
    return {
      credentials: { serviceAccount: parsed },
      settings: { propertyId: propertyId.trim() },
    };
  },

  // Cheap read used right after connect to confirm the SA actually has access.
  async validate(ctx: SyncContext) {
    try {
      const creds = readCreds(ctx);
      const settings = readSettings(ctx);
      const client = buildClient(creds);
      await client.runReport({
        property: `properties/${settings.propertyId}`,
        dateRanges: [{ startDate: "yesterday", endDate: "today" }],
        metrics: [{ name: "sessions" }],
        limit: 1,
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },

  // The hot path. One report per metric family — keeps each call small and
  // makes failures isolatable. The SDK batches under the hood.
  async sync(ctx: SyncContext): Promise<SyncResult> {
    const creds = readCreds(ctx);
    const settings = readSettings(ctx);
    const client = buildClient(creds);
    const property = `properties/${settings.propertyId}`;

    const range = { startDate: ymd(ctx.since), endDate: ymd(ctx.until) };
    const metrics: NormalizedMetric[] = [];

    // ── 1. Daily sessions + users (one row per day) ───────────────────────
    const [dailyRes] = await client.runReport({
      property,
      dateRanges: [range],
      dimensions: [{ name: "date" }],
      metrics: [{ name: "sessions" }, { name: "totalUsers" }],
      orderBys: [{ dimension: { dimensionName: "date" } }],
    });
    for (const row of dailyRes.rows ?? []) {
      const day = row.dimensionValues?.[0]?.value ?? "";
      // GA returns YYYYMMDD strings; normalize to a real Date.
      if (!/^\d{8}$/.test(day)) continue;
      const periodStart = new Date(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}T00:00:00Z`);
      const periodEnd = new Date(periodStart.getTime() + 86_400_000);
      metrics.push({
        metricKey: "sessions",
        value: toFloat(row.metricValues?.[0]?.value),
        unit: "count",
        periodStart,
        periodEnd,
      });
      metrics.push({
        metricKey: "users",
        value: toFloat(row.metricValues?.[1]?.value),
        unit: "count",
        periodStart,
        periodEnd,
      });
    }

    // ── 2. Top pages (one row per pagePath, period = whole window) ────────
    const [pagesRes] = await client.runReport({
      property,
      dateRanges: [range],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "sessions" }, { name: "bounceRate" }, { name: "averageSessionDuration" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 25,
    });
    for (const row of pagesRes.rows ?? []) {
      const path = row.dimensionValues?.[0]?.value ?? "";
      metrics.push({
        metricKey: "pageviews",
        value: toFloat(row.metricValues?.[0]?.value),
        unit: "count",
        dimensions: { pagePath: path },
        periodStart: ctx.since,
        periodEnd: ctx.until,
      });
      metrics.push({
        metricKey: "bounce_rate",
        value: toFloat(row.metricValues?.[1]?.value) * 100,
        unit: "percent",
        dimensions: { pagePath: path },
        periodStart: ctx.since,
        periodEnd: ctx.until,
      });
      metrics.push({
        metricKey: "avg_session_duration",
        value: toFloat(row.metricValues?.[2]?.value),
        unit: "seconds",
        dimensions: { pagePath: path },
        periodStart: ctx.since,
        periodEnd: ctx.until,
      });
    }

    // ── 3. Traffic sources (default channel grouping) ─────────────────────
    const [channelsRes] = await client.runReport({
      property,
      dateRanges: [range],
      dimensions: [{ name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }],
      orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
      limit: 10,
    });
    for (const row of channelsRes.rows ?? []) {
      metrics.push({
        metricKey: "sessions",
        value: toFloat(row.metricValues?.[0]?.value),
        unit: "count",
        dimensions: { channelGroup: row.dimensionValues?.[0]?.value ?? "Unknown" },
        periodStart: ctx.since,
        periodEnd: ctx.until,
      });
    }

    // ── 4. Conversions (sum across event names, full window) ──────────────
    const [convRes] = await client.runReport({
      property,
      dateRanges: [range],
      metrics: [{ name: "conversions" }],
    });
    metrics.push({
      metricKey: "conversions",
      value: toFloat(convRes.rows?.[0]?.metricValues?.[0]?.value),
      unit: "count",
      periodStart: ctx.since,
      periodEnd: ctx.until,
    });

    return { metrics, mentions: [] };
  },

  async disconnect(_ctx: SyncContext) {
    // Service accounts have nothing to revoke from our side. The user removes
    // our SA email from their GA4 property to fully cut access.
  },
};
