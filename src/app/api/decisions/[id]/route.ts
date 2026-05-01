import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const UpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  summary: z.string().min(1).max(8000).optional(),
  status: z.enum(["active", "shipped", "abandoned"]).optional(),
  reviewAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.decision.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const decision = await prisma.decision.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      reviewAt:
        parsed.data.reviewAt === undefined
          ? undefined
          : parsed.data.reviewAt === null
            ? null
            : new Date(parsed.data.reviewAt),
    },
  });

  return NextResponse.json({ decision });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const existing = await prisma.decision.findFirst({
    where: { id: params.id, userId: user.id },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.decision.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
