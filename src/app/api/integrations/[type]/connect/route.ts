// POST /api/integrations/[type]/connect
//
// Phase 2 supports the service-account model only (GA4). The body is the form
// payload from the Connections UI; the adapter validates it and returns
// credentials + settings, which we encrypt and persist.

import { NextRequest, NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAdapter } from "@/lib/integrations/adapters";
import { encryptCredentials } from "@/lib/integrations/secrets";
import { getIntegrationMeta } from "@/lib/integrations/registry";
import type { IntegrationType } from "@/lib/integrations/types";
import { getActiveWorkspaceId } from "@/lib/workspace";
import { runSync } from "@/lib/integrations/runner";

export async function POST(req: NextRequest, ctx: { params: { type: string } }) {
  const user = await requireUser();
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) {
    return NextResponse.json({ error: "No active workspace" }, { status: 400 });
  }

  // Verify the active workspace actually belongs to this user.
  const ws = await prisma.workspace.findFirst({ where: { id: workspaceId, userId: user.id } });
  if (!ws) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const type = ctx.params.type as IntegrationType;
  const meta = getIntegrationMeta(type);
  const adapter = getAdapter(type);
  if (!meta || !adapter) {
    return NextResponse.json({ error: `Unsupported integration: ${type}` }, { status: 400 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let connect;
  try {
    connect = await adapter.finishConnect({
      workspaceId,
      payload,
      redirectUri: "",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Connect failed" },
      { status: 400 },
    );
  }

  // Validate before persisting so the user gets immediate feedback.
  const validation = await adapter.validate({
    integrationId: "validation",
    workspaceId,
    credentials: connect.credentials,
    settings: connect.settings ?? {},
    since: new Date(Date.now() - 86_400_000),
    until: new Date(),
  });
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error ?? "Validation failed" },
      { status: 400 },
    );
  }

  const integration = await prisma.integration.upsert({
    where: { workspaceId_type: { workspaceId, type } },
    create: {
      workspaceId,
      type,
      status: "connected",
      credentialsEncrypted: encryptCredentials(connect.credentials),
      settings: connect.settings ? JSON.stringify(connect.settings) : null,
      syncIntervalMinutes: meta.defaultSyncIntervalMinutes,
      // Trigger the cron on the next tick.
      nextSyncAt: new Date(),
    },
    update: {
      status: "connected",
      credentialsEncrypted: encryptCredentials(connect.credentials),
      settings: connect.settings ? JSON.stringify(connect.settings) : null,
      lastSyncError: null,
      nextSyncAt: new Date(),
    },
  });

  // Kick off an immediate sync so the dashboard is populated by the time the
  // user navigates back. Failures still return ok=true; the integration will
  // retry on the next cron tick.
  try {
    await runSync({ integrationId: integration.id });
  } catch {
    /* runSync already wrote lastSyncError */
  }

  return NextResponse.json({ ok: true, integrationId: integration.id });
}
