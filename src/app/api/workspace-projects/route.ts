import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const CreateProjectSchema = z.object({
  name: z.string().min(1).max(160),
  repoUrl: z.string().url().max(500),
  repoProvider: z.string().max(40).optional(),
  branch: z.string().max(120).optional(),
  executionMode: z.enum(["remote", "local-bridge"]).optional(),
  runtime: z.string().max(120).optional(),
  buildCommand: z.string().max(300).optional(),
  testCommand: z.string().max(300).optional(),
  installCommand: z.string().max(300).optional(),
  workingDirectory: z.string().max(500).optional(),
  targetPath: z.string().max(500).optional(),
  writePolicy: z.enum(["restricted", "workspace", "full"]).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const projects = await prisma.workspaceProject.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      roadmaps: {
        select: { id: true, title: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = CreateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const data = parsed.data;
  const project = await prisma.workspaceProject.create({
    data: {
      userId: user.id,
      name: data.name,
      repoUrl: data.repoUrl,
      repoProvider: data.repoProvider ?? "github",
      branch: data.branch ?? "main",
      executionMode: data.executionMode ?? "remote",
      runtime: data.runtime ?? null,
      buildCommand: data.buildCommand ?? null,
      testCommand: data.testCommand ?? null,
      installCommand: data.installCommand ?? null,
      workingDirectory: data.workingDirectory ?? null,
      targetPath: data.targetPath ?? null,
      writePolicy: data.writePolicy ?? "restricted",
    },
  });

  return NextResponse.json({ project }, { status: 201 });
}

