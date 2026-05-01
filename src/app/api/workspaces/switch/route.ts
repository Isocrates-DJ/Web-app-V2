import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { WORKSPACE_COOKIE } from "@/lib/workspace";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { workspaceId } = await request.json().catch(() => ({}));

  if (workspaceId) {
    const ws = await prisma.workspace.findFirst({
      where: { id: workspaceId, userId: user.id },
    });
    if (!ws) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(WORKSPACE_COOKIE, workspaceId ?? "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  });
  return res;
}
