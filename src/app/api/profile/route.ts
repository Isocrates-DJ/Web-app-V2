import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const FIELD = z.string().max(2000).optional().nullable().transform((v) => (v ?? "").trim() || null);

const ProfileSchema = z.object({
  businessName: FIELD,
  oneLiner: FIELD,
  whatYouSell: FIELD,
  idealClient: FIELD,
  stage: FIELD,
  monthlyRevenue: FIELD,
  positioning: FIELD,
  topChallenges: FIELD,
  goals90Days: FIELD,
  additionalContext: FIELD,
});

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = ProfileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  await prisma.businessProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
  });

  return NextResponse.json({ ok: true });
}
