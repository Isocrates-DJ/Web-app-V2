// Single hot path for syncing one integration.
// Idempotent: safe to call from cron and from manual "Refresh now" without locking.
// Records lastSyncedAt + lastSyncError on every run so the UI always reflects state.

import { prisma } from "@/lib/db";
import { getAdapter } from "./adapters";
import { decryptCredentials } from "./secrets";
import type { IntegrationType, NormalizedMetric, NormalizedMention, SyncContext } from "./types";

interface RunSyncOptions {
  integrationId: string;
  // How far back to pull. Defaults to 30 days; cron uses this, manual refresh
  // can pass a tighter window.
  windowDays?: number;
}

export interface RunSyncOutcome {
  ok: boolean;
  metricsWritten: number;
  mentionsWritten: number;
  error?: string;
  warning?: string;
}

const DEFAULT_WINDOW_DAYS = 30;
const MAX_ATTEMPTS = 3;

// Exponential backoff between adapter attempts. Provider rate-limits and transient
// 5xx are common — three tries with growing pauses absorbs most of them.
async function withRetry<T>(fn: () => Promise<T>, attempts = MAX_ATTEMPTS): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i < attempts - 1) {
        const wait = 500 * 2 ** i + Math.random() * 250;
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  }
  throw lastErr;
}

export async function runSync({ integrationId, windowDays = DEFAULT_WINDOW_DAYS }: RunSyncOptions): Promise<RunSyncOutcome> {
  const integration = await prisma.integration.findUnique({ where: { id: integrationId } });
  if (!integration) {
    return { ok: false, metricsWritten: 0, mentionsWritten: 0, error: "integration not found" };
  }

  const adapter = getAdapter(integration.type as IntegrationType);
  if (!adapter) {
    return {
      ok: false,
      metricsWritten: 0,
      mentionsWritten: 0,
      error: `no adapter implemented for type "${integration.type}"`,
    };
  }

  const credentials = decryptCredentials(integration.credentialsEncrypted);
  const settings = integration.settings ? (JSON.parse(integration.settings) as Record<string, unknown>) : {};

  const until = new Date();
  const since = new Date(until.getTime() - windowDays * 86_400_000);

  const ctx: SyncContext = {
    integrationId: integration.id,
    workspaceId: integration.workspaceId,
    credentials,
    settings,
    since,
    until,
  };

  let metrics: NormalizedMetric[] = [];
  let mentions: NormalizedMention[] = [];
  let warning: string | undefined;

  try {
    const result = await withRetry(() => adapter.sync(ctx));
    metrics = result.metrics;
    mentions = result.mentions;
    warning = result.warning;
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await prisma.integration.update({
      where: { id: integration.id },
      data: {
        status: "error",
        lastSyncError: error,
        // Still bump nextSyncAt so we don't hammer the provider on every cron tick.
        nextSyncAt: new Date(Date.now() + integration.syncIntervalMinutes * 60_000),
      },
    });
    return { ok: false, metricsWritten: 0, mentionsWritten: 0, error };
  }

  // Persist normalized rows. Snapshots are append-only; mentions dedupe by externalId.
  if (metrics.length > 0) {
    await prisma.metricSnapshot.createMany({
      data: metrics.map((m) => ({
        workspaceId: integration.workspaceId,
        integrationId: integration.id,
        metricKey: m.metricKey,
        channel: m.channel ?? null,
        value: m.value,
        unit: m.unit ?? null,
        dimensions: m.dimensions ? JSON.stringify(m.dimensions) : null,
        periodStart: m.periodStart,
        periodEnd: m.periodEnd,
      })),
    });
  }

  if (mentions.length > 0) {
    // Upsert one-by-one so the dedup unique([integrationId, externalId]) takes effect.
    // The volume is low (tens per sync) so the loop cost is fine.
    for (const mention of mentions) {
      const externalId = mention.externalId ?? mention.url;
      await prisma.mention.upsert({
        where: { integrationId_externalId: { integrationId: integration.id, externalId } },
        create: {
          workspaceId: integration.workspaceId,
          integrationId: integration.id,
          source: mention.source,
          externalId,
          url: mention.url,
          domain: mention.domain ?? null,
          title: mention.title,
          snippet: mention.snippet ?? null,
          author: mention.author ?? null,
          sentiment: mention.sentiment ?? null,
          publishedAt: mention.publishedAt,
        },
        update: {
          // Title and snippet can be revised by the source; keep them fresh.
          title: mention.title,
          snippet: mention.snippet ?? null,
          sentiment: mention.sentiment ?? null,
        },
      });
    }
  }

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      status: "connected",
      lastSyncedAt: new Date(),
      lastSyncError: null,
      nextSyncAt: new Date(Date.now() + integration.syncIntervalMinutes * 60_000),
    },
  });

  return {
    ok: true,
    metricsWritten: metrics.length,
    mentionsWritten: mentions.length,
    warning,
  };
}

// Cron entry point. Pulls every integration whose nextSyncAt has elapsed
// (or never been set) and runs them sequentially. Sequential keeps memory
// flat on Vercel's small functions; we'll parallelize once we have more sources.
export async function runDueSyncs(): Promise<{ ran: number; succeeded: number; failed: number }> {
  const due = await prisma.integration.findMany({
    where: {
      status: { in: ["connected", "error"] },
      OR: [{ nextSyncAt: null }, { nextSyncAt: { lte: new Date() } }],
    },
    select: { id: true },
  });

  let succeeded = 0;
  let failed = 0;
  for (const { id } of due) {
    const out = await runSync({ integrationId: id });
    if (out.ok) succeeded++;
    else failed++;
  }
  return { ran: due.length, succeeded, failed };
}
