import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getTier } from "@/lib/rate-limit";
import { canCreateWorkspace, getUserWorkspaces } from "@/lib/workspace";

const CreateSchema = z.object({
  name: z.string().min(1).max(60),
  description: z.string().max(200).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspaces = await getUserWorkspaces(user.id);
  return NextResponse.json({ workspaces });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tier = getTier(user);
  const allowed = await canCreateWorkspace(user.id, tier);
  if (!allowed) {
    const { WORKSPACE_LIMITS } = await import("@/lib/workspace");
    return NextResponse.json(
      { error: `Your ${tier} plan allows ${WORKSPACE_LIMITS[tier]} workspace(s). Upgrade to add more.` },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const workspace = await prisma.workspace.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
    },
  });

  return NextResponse.json({ workspace }, { status: 201 });
}
