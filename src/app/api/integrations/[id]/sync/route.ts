// POST /api/integrations/[id]/sync — manual "Refresh now". Rate-limited to one
// invocation per minute per integration so users can't hammer the provider.

import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { runSync } from "@/lib/integrations/runner";
import { getActiveWorkspaceId } from "@/lib/workspace";

const MIN_INTERVAL_MS = 60_000;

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
  if (!integration) {
    return NextResponse.json({ error: "Integration not found" }, { status: 404 });
  }

  if (integration.lastSyncedAt && Date.now() - integration.lastSyncedAt.getTime() < MIN_INTERVAL_MS) {
    const waitMs = MIN_INTERVAL_MS - (Date.now() - integration.lastSyncedAt.getTime());
    return NextResponse.json(
      { error: `Too soon — try again in ${Math.ceil(waitMs / 1000)}s` },
      { status: 429 },
    );
  }

  const out = await runSync({ integrationId: integration.id });
  return NextResponse.json(out);
}
