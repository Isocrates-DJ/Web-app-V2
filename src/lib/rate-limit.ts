import { prisma } from "./db";

// ─── Anthropic pricing (per million tokens, April 2026) ──────────────────────
export const MODEL_COSTS: Record<string, { inputPPM: number; outputPPM: number }> = {
  "claude-3-5-haiku-20241022": { inputPPM: 0.80,  outputPPM: 4.00  },
  "claude-sonnet-4-6": { inputPPM: 3.00,  outputPPM: 15.00 },
  "claude-opus-4-7":   { inputPPM: 15.00, outputPPM: 75.00 },
};

const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6";

export function calcCostUsd(model: string, inputTokens: number, outputTokens: number): number {
  const prices = MODEL_COSTS[model] ?? MODEL_COSTS[DEFAULT_MODEL];
  return (inputTokens * prices.inputPPM + outputTokens * prices.outputPPM) / 1_000_000;
}

// ─── Weekly budget per tier (USD) ────────────────────────────────────────────
//
// Target margins from strategy:
//   Free  : €0/month  → we absorb cost → cap at $0.10/week (~$0.43/month)
//   Pro   : €24/month → ~89% margin    → max API spend $2.92/month → $0.73/week
//   Builder: €69/month → ~75% margin   → max API spend $18.25/month → $4.56/week
//
// These are HARD caps — a user cannot exceed them regardless of message count.
// Adjust via env vars to tune without redeploying.

function weeklyBudgetUsd(tier: "free" | "pro" | "builder"): number {
  switch (tier) {
    case "free":    return parseFloat(process.env.FREE_WEEKLY_BUDGET_USD    ?? "0.10");
    case "pro":     return parseFloat(process.env.PRO_WEEKLY_BUDGET_USD     ?? "0.73");
    case "builder": return parseFloat(process.env.BUILDER_WEEKLY_BUDGET_USD ?? "4.56");
  }
}

// ─── Weekly period bounds (Mon 00:00 → next Mon 00:00 UTC) ───────────────────
export function currentWeekBounds(): { start: Date; end: Date } {
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0 = Sunday
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - daysToMonday);
  monday.setUTCHours(0, 0, 0, 0);
  const nextMonday = new Date(monday);
  nextMonday.setUTCDate(monday.getUTCDate() + 7);
  return { start: monday, end: nextMonday };
}

// ─── Types ───────────────────────────────────────────────────────────────────
export type Tier = "free" | "pro" | "builder";

export type UsageInfo = {
  tier: Tier;
  spentUsd: number;
  budgetUsd: number;
  remainingUsd: number;
  percentUsed: number;
  periodStart: Date;
  periodEnd: Date;
  // kept for backward compat with any UI that checks these
  used: number;
  limit: number;
  isPro: boolean;
};

export function getTier(user: { isPro: boolean; isBuilder?: boolean }): Tier {
  if ((user as { isBuilder?: boolean }).isBuilder) return "builder";
  if (user.isPro) return "pro";
  return "free";
}

// ─── Core functions ───────────────────────────────────────────────────────────
export async function getUsage(
  userId: string,
  isPro: boolean,
  isBuilder = false,
): Promise<UsageInfo> {
  const { start, end } = currentWeekBounds();
  const tier = isBuilder ? "builder" : isPro ? "pro" : "free";
  const budgetUsd = weeklyBudgetUsd(tier);

  // Sum actual cost of all assistant messages this week (cost is logged on assistant turn)
  const result = await prisma.message.aggregate({
    where: {
      userId,
      role: "assistant",
      createdAt: { gte: start, lt: end },
    },
    _sum: { costUsd: true },
    _count: { id: true },
  });

  const spentUsd = result._sum.costUsd ?? 0;
  const remainingUsd = Math.max(0, budgetUsd - spentUsd);
  const percentUsed = budgetUsd > 0 ? Math.min(100, Math.round((spentUsd / budgetUsd) * 100)) : 0;

  return {
    tier,
    spentUsd,
    budgetUsd,
    remainingUsd,
    percentUsed,
    periodStart: start,
    periodEnd: end,
    // backward-compat shims
    used: result._count.id,
    limit: Math.round(budgetUsd / 0.023), // approx Sonnet messages for display
    isPro,
  };
}

// ─── Gate check: can this user send another message? ─────────────────────────
// We estimate the cost of the NEXT message before it's sent.
// Default estimate: 5000 input + 600 output tokens on Sonnet (conservative).
export async function canSendMessage(
  userId: string,
  isPro: boolean,
  isBuilder = false,
  model = DEFAULT_MODEL,
): Promise<{ allowed: boolean; usage: UsageInfo }> {
  const usage = await getUsage(userId, isPro, isBuilder);

  // Estimate cost of next message (worst case: Sonnet, 5000 in + 600 out)
  const estimatedCost = calcCostUsd(model, 5000, 600);

  const allowed = usage.remainingUsd >= estimatedCost;
  return { allowed, usage };
}
