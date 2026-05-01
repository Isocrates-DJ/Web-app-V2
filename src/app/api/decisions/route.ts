import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const CreateSchema = z.object({
  agentSlug: z.string().min(1).max(100),
  conversationId: z.string().optional().nullable(),
  title: z.string().min(1).max(200),
  summary: z.string().min(1).max(8000),
  reviewAt: z.string().datetime().optional().nullable(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const decisions = await prisma.decision.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ decisions });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const decision = await prisma.decision.create({
    data: {
      userId: user.id,
      agentSlug: parsed.data.agentSlug,
      conversationId: parsed.data.conversationId ?? null,
      title: parsed.data.title.trim(),
      summary: parsed.data.summary.trim(),
      reviewAt: parsed.data.reviewAt ? new Date(parsed.data.reviewAt) : null,
    },
  });

  return NextResponse.json({ decision });
}
