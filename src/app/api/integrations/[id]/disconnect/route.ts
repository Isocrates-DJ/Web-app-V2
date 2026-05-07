// POST /api/integrations/[id]/disconnect — clear credentials, mark disconnected,
// keep historical metric snapshots (so the trend chart doesn't lose history).

import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAdapter } from "@/lib/integrations/adapters";
import { decryptCredentials } from "@/lib/integrations/secrets";
import type { IntegrationType } from "@/lib/integrations/types";
import { getActiveWorkspaceId } from "@/lib/workspace";

export async function POST(_req: Request, ctx: { params: { id: string } }) {
  const user = await requireUser();
  const workspaceId = getActiveWorkspaceId();
  if (!workspaceId) {
    return NextResponse.json({ error: "No active workspace" }, { status: 400 });
  }

  const integration = await prisma.integration.findFirst({
    where: {
      id: ctx.params.id,
      workspace: { userId: user.id, id: workspaceId },
    },
  });
  if (!integration) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Best-effort revoke at the provider. Failures here don't block the local state change.
  const adapter = getAdapter(integration.type as IntegrationType);
  if (adapter) {
    try {
      await adapter.disconnect({
        integrationId: integration.id,
        workspaceId,
        credentials: decryptCredentials(integration.credentialsEncrypted),
        settings: integration.settings ? JSON.parse(integration.settings) : {},
        since: new Date(),
        until: new Date(),
      });
    } catch {
      /* swallow — local disconnect still proceeds */
    }
  }

  await prisma.integration.update({
    where: { id: integration.id },
    data: {
      status: "disconnected",
      credentialsEncrypted: null,
      lastSyncError: null,
      nextSyncAt: null,
    },
  });

  return NextResponse.json({ ok: true });
}
