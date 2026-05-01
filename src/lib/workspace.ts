import { cookies } from "next/headers";
import { prisma } from "./db";
import type { Tier } from "./rate-limit";

export const WORKSPACE_COOKIE = "eleviq_ws";

export const WORKSPACE_LIMITS: Record<Tier, number> = {
  free: 0,
  pro: 1,
  builder: 3,
};

export type WorkspaceData = {
  id: string;
  name: string;
  description: string | null;
  businessName: string | null;
  oneLiner: string | null;
  whatYouSell: string | null;
  idealClient: string | null;
  stage: string | null;
  monthlyRevenue: string | null;
  positioning: string | null;
  topChallenges: string | null;
  goals90Days: string | null;
  additionalContext: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export function getActiveWorkspaceId(): string | null {
  const val = cookies().get(WORKSPACE_COOKIE)?.value;
  return val && val.length > 0 ? val : null;
}

export async function getActiveWorkspace(userId: string): Promise<WorkspaceData | null> {
  const wsId = getActiveWorkspaceId();
  if (!wsId) return null;
  return prisma.workspace.findFirst({
    where: { id: wsId, userId },
  }) as Promise<WorkspaceData | null>;
}

export async function getUserWorkspaces(userId: string): Promise<(WorkspaceData & { _count: { conversations: number; decisions: number } })[]> {
  return prisma.workspace.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { conversations: true, decisions: true } },
    },
  }) as Promise<(WorkspaceData & { _count: { conversations: number; decisions: number } })[]>;
}

export async function canCreateWorkspace(userId: string, tier: Tier): Promise<boolean> {
  const limit = WORKSPACE_LIMITS[tier];
  if (limit === 0) return false;
  const count = await prisma.workspace.count({ where: { userId } });
  return count < limit;
}
