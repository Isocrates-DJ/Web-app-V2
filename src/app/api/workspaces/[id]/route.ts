import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const UpdateSchema = z.object({
  name: z.string().min(1).max(60).optional(),
  description: z.string().max(200).nullable().optional(),
  businessName: z.string().max(120).nullable().optional(),
  oneLiner: z.string().max(200).nullable().optional(),
  whatYouSell: z.string().max(500).nullable().optional(),
  idealClient: z.string().max(500).nullable().optional(),
  stage: z.string().max(80).nullable().optional(),
  monthlyRevenue: z.string().max(80).nullable().optional(),
  positioning: z.string().max(500).nullable().optional(),
  topChallenges: z.string().max(500).nullable().optional(),
  goals90Days: z.string().max(500).nullable().optional(),
  additionalContext: z.string().max(1000).nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await prisma.workspace.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!workspace) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const updated = await prisma.workspace.update({
    where: { id: params.id },
    data: parsed.data,
  });

  return NextResponse.json({ workspace: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspace = await prisma.workspace.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!workspace) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.workspace.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
