import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const CreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  projectId: z.string().optional(),
  steps: z.array(
    z.object({
      title: z.string().min(1).max(300),
      agentSlug: z.string().optional(),
      prompt: z.string().max(4000).optional(),
      benefit: z.string().max(300).optional(),
      buildCommand: z.string().max(300).optional(),
      testCommand: z.string().max(300).optional(),
      targetPath: z.string().max(500).optional(),
      writePolicy: z.enum(["restricted", "workspace", "full"]).optional(),
    }),
  ).min(1).max(50),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmaps = await prisma.roadmap.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      steps: { orderBy: { order: "asc" } },
    },
  });

  return NextResponse.json({ roadmaps });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const roadmap = await prisma.roadmap.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      projectId: parsed.data.projectId ?? null,
      steps: {
        create: parsed.data.steps.map((s, i) => ({
          order: i + 1,
          title: s.title,
          agentSlug: s.agentSlug ?? null,
          prompt: s.prompt ?? null,
          benefit: s.benefit ?? null,
          buildCommand: s.buildCommand ?? null,
          testCommand: s.testCommand ?? null,
          targetPath: s.targetPath ?? null,
          writePolicy: s.writePolicy ?? "restricted",
          status: "pending",
        })),
      },
    },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  return NextResponse.json({ roadmap }, { status: 201 });
}
