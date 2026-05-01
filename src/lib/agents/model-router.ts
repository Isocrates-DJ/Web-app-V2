/**
 * Smart model routing for ELEVIQ agents
 * Selects the optimal Claude model based on agent type, message content, and user tier
 * Target: ~40% cost savings vs. always using Sonnet, with zero quality loss
 */

export type UserTier = "free" | "pro" | "builder";

export type ModelName = "claude-haiku-4-5-20251001" | "claude-sonnet-4-6" | "claude-opus-4-7";

export const ALL_MODELS: ModelName[] = [
  "claude-haiku-4-5-20251001",
  "claude-sonnet-4-6",
  "claude-opus-4-7",
];

export const MODEL_OPTIONS: Record<UserTier, ModelName[]> = {
  free:    ["claude-haiku-4-5-20251001"],
  pro:     ["claude-haiku-4-5-20251001", "claude-sonnet-4-6"],
  builder: ["claude-haiku-4-5-20251001", "claude-sonnet-4-6", "claude-opus-4-7"],
};

export const MODEL_LABELS: Record<ModelName, { short: string; desc: string }> = {
  "claude-haiku-4-5-20251001": { short: "Haiku",  desc: "Fast & cheap"    },
  "claude-sonnet-4-6":         { short: "Sonnet", desc: "Balanced"        },
  "claude-opus-4-7":           { short: "Opus",   desc: "Most powerful"   },
};

const STRATEGY_KEYWORDS = /\b(strateg|plan|analys|compar|decid|priorit|vision|roadmap|budget|forecast|financi|profit|pricing|posit|target|goal|risk|opportunity)\b/i;
const COMPLEX_KEYWORDS =
  /\b(diep|volledig|gedetailleerd|comprehensive|thorough|deep|complex|intricate)\b/i;

/**
 * Select the optimal model for a given request
 * Routing logic:
 * - Strategy/Finance agents: always Sonnet (they require sophisticated reasoning)
 * - Content agents: Haiku for short (<40w) or simple tasks, Sonnet for strategic content
 * - Builder tier + complex requests: offer Opus (premium tier agents can request it)
 */
export function selectModel(
  agentSlug: string,
  messageText: string,
  userTier: UserTier,
): ModelName {
  const wordCount = messageText.split(/\s+/).length;
  const hasStrategyKeywords = STRATEGY_KEYWORDS.test(messageText);
  const hasComplexKeywords = COMPLEX_KEYWORDS.test(messageText);

  // Strategy agents always use Sonnet (sophisticated reasoning required)
  if (
    agentSlug === "business-strategy" ||
    agentSlug === "offer-architect" ||
    agentSlug === "finance-profit-optimizer"
  ) {
    return "claude-sonnet-4-6";
  }

  // Finance agents always use Sonnet (accuracy > cost)
  if (agentSlug.includes("finance") || agentSlug.includes("profit")) {
    return "claude-sonnet-4-6";
  }

  // Builder tier with explicit complex requests -> Opus
  if (userTier === "builder" && hasComplexKeywords) {
    return "claude-opus-4-7";
  }

  // Content/Sales agents: Haiku for short/simple, Sonnet for longer/strategic
  if (
    agentSlug === "marketing-content" ||
    agentSlug.includes("content") ||
    agentSlug === "sales-growth-engine" ||
    agentSlug.includes("sales")
  ) {
    // Very short messages: Haiku (short copy, hooks, templates)
    if (wordCount < 40) {
      return "claude-haiku-4-5-20251001";
    }

    // Strategy keywords or longer messages: Sonnet
    if (hasStrategyKeywords || wordCount >= 100) {
      return "claude-sonnet-4-6";
    }

    // Medium length with no strategic intent: Haiku
    return "claude-haiku-4-5-20251001";
  }

  // Memory/Summarization agents: Haiku (batch, no latency)
  if (agentSlug.includes("memory") || agentSlug.includes("summariz")) {
    return "claude-haiku-4-5-20251001";
  }

  // Automation/Flow agents: Haiku (trigger evaluation, simple chaining)
  if (agentSlug.includes("flow") || agentSlug.includes("automation")) {
    return "claude-haiku-4-5-20251001";
  }

  // Default for unknown agents: Sonnet (safe choice)
  return "claude-sonnet-4-6";
}

/**
 * Get max_tokens limit per model
 * Prevents runaway token usage while respecting model capabilities
 */
export function getMaxTokensForModel(model: ModelName): number {
  switch (model) {
    case "claude-haiku-4-5-20251001":
      return 800; // Haiku: concise outputs
    case "claude-sonnet-4-6":
      return 1200; // Sonnet: balanced depth
    case "claude-opus-4-7":
      return 2000; // Opus: full-featured responses
  }
}
