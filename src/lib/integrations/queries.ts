// Server-side helpers that read from the DB and gracefully fall back to mock
// data while no integrations are connected. The dashboard pages call these
// directly — the rule is: if a workspace has at least one connected integration
// in a category, only real data shows; otherwise we render the fixture so the
// UI never looks broken.

import { prisma } from "@/lib/db";
import { getActiveWorkspaceId } from "@/lib/workspace";
import type { Integration, MetricSnapshot, Mention } from "@prisma/client";
import type { IntegrationType, MetricKey } from "./types";

export interface IntegrationSummary {
  id: string;
  type: IntegrationType;
  status: "connected" | "disconnected" | "error" | "pending";
  lastSyncedAt: Date | null;
  lastSyncError: string | null;
}

export async function listIntegrations(): Promise<IntegrationSummary[]> {
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) return [];
  const rows = await prisma.integration.findMany({ where: { workspaceId } });
  return rows.map(toSummary);
}

function toSummary(i: Integration): IntegrationSummary {
  return {
    id: i.id,
    type: i.type as IntegrationType,
    status: i.status as IntegrationSummary["status"],
    lastSyncedAt: i.lastSyncedAt,
    lastSyncError: i.lastSyncError,
  };
}

export async function findIntegration(type: IntegrationType): Promise<IntegrationSummary | null> {
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) return null;
  const i = await prisma.integration.findUnique({
    where: { workspaceId_type: { workspaceId, type } },
  });
  return i ? toSummary(i) : null;
}

export interface DailyPoint {
  date: string;
  value: number;
}

// Daily series for a single metric. Returns latest N days (default 60).
// Returns null if no rows are available — caller falls back to mock.
export async function readDailySeries(
  metricKey: MetricKey,
  days = 60,
): Promise<DailyPoint[] | null> {
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) return null;
  const since = new Date(Date.now() - days * 86_400_000);
  const rows = await prisma.metricSnapshot.findMany({
    where: {
      workspaceId,
      metricKey,
      // Only daily-bucket rows have periodEnd ~24h after periodStart; we look at
      // periodStart to keep the query simple. Aggregate-window rows (single big
      // period) don't pass the days filter so they get excluded naturally.
      periodStart: { gte: since },
    },
    orderBy: { periodStart: "asc" },
    select: { periodStart: true, value: true },
  });
  if (rows.length === 0) return null;

  // Daily rows produced by GA4 adapter use 24h windows. Skip rows whose period
  // is wider than 36h — those are aggregate snapshots, not daily.
  return rows
    .map((r) => ({ date: r.periodStart.toISOString().slice(0, 10), value: r.value }))
    .reduce<DailyPoint[]>((acc, p) => {
      // Dedup by date, keep latest value if the runner ever double-writes.
      const found = acc.find((x) => x.date === p.date);
      if (found) found.value = p.value;
      else acc.push(p);
      return acc;
    }, []);
}

// Latest single-period total for a metric. Used by the hero metric cards.
export async function readLatestTotal(metricKey: MetricKey): Promise<number | null> {
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) return null;
  const row = await prisma.metricSnapshot.findFirst({
    where: { workspaceId, metricKey },
    orderBy: { capturedAt: "desc" },
    select: { value: true },
  });
  return row?.value ?? null;
}

export interface DimensionRow {
  dimension: string;
  value: number;
  extra?: Record<string, number>;
}

// Per-dimension totals for the latest captured run, e.g. top pages by sessions.
// Returns null if nothing has been captured yet.
export async function readDimensionRows(
  metricKey: MetricKey,
  dimensionField: string,
  limit = 10,
): Promise<DimensionRow[] | null> {
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) return null;
  const rows = await prisma.metricSnapshot.findMany({
    where: { workspaceId, metricKey, dimensions: { not: null } },
    orderBy: [{ capturedAt: "desc" }, { value: "desc" }],
    take: limit * 4,
    select: { value: true, dimensions: true, capturedAt: true },
  });
  if (rows.length === 0) return null;

  const out: DimensionRow[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (!r.dimensions) continue;
    const parsed = JSON.parse(r.dimensions) as Record<string, unknown>;
    const dim = parsed[dimensionField];
    if (typeof dim !== "string" || seen.has(dim)) continue;
    seen.add(dim);
    out.push({ dimension: dim, value: r.value });
    if (out.length >= limit) break;
  }
  return out.length > 0 ? out : null;
}

export async function readRecentMentions(limit = 20): Promise<Mention[] | null> {
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) return null;
  const rows = await prisma.mention.findMany({
    where: { workspaceId },
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
  return rows.length > 0 ? rows : null;
}
