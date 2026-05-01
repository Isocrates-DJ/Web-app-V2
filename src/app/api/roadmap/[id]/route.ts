import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const UpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  autoRun: z.boolean().optional(),
});

async function getOwned(id: string, userId: string) {
  return prisma.roadmap.findFirst({ where: { id, userId } });
}

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmap = await prisma.roadmap.findFirst({
    where: { id: params.id, userId: user.id },
    include: { steps: { orderBy: { order: "asc" } } },
  });
  if (!roadmap) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ roadmap });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await getOwned(params.id, user.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const roadmap = await prisma.roadmap.update({
    where: { id: params.id },
    data: parsed.data,
    include: { steps: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json({ roadmap });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await getOwned(params.id, user.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.roadmap.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
