import type { AgentConfig } from "./agents";

export type Playbook = {
  slug: string;
  code: string;
  title: string;
  outcome: string;
  audience: "Founders" | "Operators" | "Builders" | "Marketers" | "Anyone";
  estMinutes: number;
  agentSlug: AgentConfig["slug"];
  steps: { prompt: string; hint?: string }[];
};

export const PLAYBOOKS: Playbook[] = [
  {
    slug: "pick-your-niche",
    code: "PB-01",
    title: "Pick your niche",
    outcome: "A sharp, specific niche and the one-liner to match.",
    audience: "Founders",
    estMinutes: 20,
    agentSlug: "business-strategy",
    steps: [
      {
        prompt:
          "Given my business profile, give me a shortlist of 3 realistic niches I could own in 12 months. Rank them. For each: why it fits me, market size, competitor density, and what I'd lose by picking it.",
        hint: "The agent reads your profile — no need to repeat yourself.",
      },
      {
        prompt:
          "Pick the niche with the best 12-month EBITDA trajectory for me specifically. Defend the pick. What assumptions is it sensitive to?",
      },
      {
        prompt:
          "Draft my niche-specific one-liner (max 15 words) and 3 alternatives. Then pick the winner and explain why.",
      },
    ],
  },
  {
    slug: "validate-an-offer",
    code: "PB-02",
    title: "Validate an offer in a week",
    outcome: "A structured offer you can put in front of 10 prospects this week.",
    audience: "Founders",
    estMinutes: 25,
    agentSlug: "offer-architect",
    steps: [
      {
        prompt:
          "I want to turn my current service into a productized offer. Sketch 3 distinct offer shapes — different scopes, promises, and prices. Which is most defensible?",
      },
      {
        prompt:
          "Take the strongest option and stress-test it. What are the top 3 objections a buyer will raise? Rewrite the offer to neutralize each.",
      },
      {
        prompt:
          "Draft a 1-page sales doc for this offer: promise, who it's for, what you get, timeline, price, proof, call-to-action. Copy-ready.",
      },
    ],
  },
  {
    slug: "raise-prices",
    code: "PB-03",
    title: "Raise prices without losing clients",
    outcome: "A new pricing structure and the email that sells it.",
    audience: "Operators",
    estMinutes: 20,
    agentSlug: "offer-architect",
    steps: [
      {
        prompt:
          "Analyze my current pricing. Where am I leaving money on the table? Where am I underselling vs. overselling?",
      },
      {
        prompt:
          "Propose a new 3-tier pricing structure that anchors clients toward the middle tier. Justify each tier's price and inclusions.",
      },
      {
        prompt:
          "Write the email announcing the price change to existing clients. Honest, confident, not apologetic. Include a 30-day grace window.",
      },
    ],
  },
  {
    slug: "first-month-linkedin",
    code: "PB-04",
    title: "Your first month of LinkedIn",
    outcome: "12 posts planned across 4 pillars, week 1 drafted.",
    audience: "Marketers",
    estMinutes: 30,
    agentSlug: "marketing-content",
    steps: [
      {
        prompt:
          "Define 4 content pillars for me on LinkedIn that will build authority with my ideal client. No hustle-bro pillars. Rooted in how premium SME buyers actually decide.",
      },
      {
        prompt:
          "Build a 4-week content calendar: 3 posts per week, 12 total, mapped to the pillars. Each row: pillar, angle, awareness level, hook idea.",
      },
      {
        prompt:
          "Draft the 3 posts for week 1. Full copy. Tight hooks, specific, no generic wisdom.",
      },
    ],
  },
  {
    slug: "landing-page-that-converts",
    code: "PB-05",
    title: "Write a landing page that converts",
    outcome: "Hero, objections section, and CTA — copy-ready.",
    audience: "Builders",
    estMinutes: 25,
    agentSlug: "marketing-content",
    steps: [
      {
        prompt:
          "Clarify the single promise my landing page should make. Not 3 promises — one. Defend the pick in terms of buyer awareness and competitive claims.",
      },
      {
        prompt:
          "Draft the hero section: eyebrow, headline, sub-headline, primary CTA, 1 line of social proof. Three full options with different angles. Pick the strongest.",
      },
      {
        prompt:
          "Draft the objections section (3 objections → 3 rebuttals, 1-liners each) and the final CTA block. Conversion-tested structure.",
      },
    ],
  },
  {
    slug: "plan-your-first-web-app",
    code: "PB-06",
    title: "Plan your first web app",
    outcome: "A scoped v1 you can actually build and ship.",
    audience: "Builders",
    estMinutes: 30,
    agentSlug: "business-strategy",
    steps: [
      {
        prompt:
          "Here's the web app idea I'm wrestling with: [describe it in one paragraph]. Reflect it back to me in one clean sentence — what it is, who it's for, what outcome.",
      },
      {
        prompt:
          "Identify the smallest v1 that still delivers the core outcome. Cut every feature that isn't load-bearing. What's left? What did you cut and why?",
      },
      {
        prompt:
          "Given I'm a [solo builder / small team / non-technical founder], recommend a tech stack I can actually finish. Trade off speed-to-ship vs. future flexibility. Justify.",
      },
      {
        prompt:
          "Write the 1-page spec: problem, user, v1 scope, non-goals, success metric, stack, rough timeline. Something I can hand to a developer or use as my own compass.",
      },
    ],
  },
  {
    slug: "ship-mvp-30-days",
    code: "PB-07",
    title: "Ship an MVP in 30 days",
    outcome: "A 4-week plan and a launch announcement.",
    audience: "Builders",
    estMinutes: 30,
    agentSlug: "business-strategy",
    steps: [
      {
        prompt:
          "Here's my current feature list for v1: [paste]. Cut it to the 20% that delivers 80% of the value. Defend each cut — what gets worse, what stays acceptable.",
      },
      {
        prompt:
          "Build a 4-week milestone plan: week 1, 2, 3, 4. What must ship each week? What's the demo at the end of each week that proves I'm on track?",
      },
      {
        prompt:
          "Write the launch announcement — LinkedIn post + email to my list. Honest about v1 limitations, confident about the direction, clear CTA.",
      },
    ],
  },
  {
    slug: "audit-my-website",
    code: "PB-08",
    title: "Audit my website",
    outcome: "A diagnosis of what's unclear plus 3 rewrite options.",
    audience: "Anyone",
    estMinutes: 15,
    agentSlug: "marketing-content",
    steps: [
      {
        prompt:
          "My website is [paste URL + paste the actual hero copy here]. A cold visitor lands here. What's unclear, missing, or too generic? Rank issues by impact.",
      },
      {
        prompt:
          "Given my business profile, what should my hero actually say? Name the 1 thing this page must communicate in the first 5 seconds.",
      },
      {
        prompt:
          "Give me 3 hero rewrites in different tones: sharp/direct, warm/consultative, bold/opinionated. Each: headline, sub-headline, CTA. Pick the best for me and say why.",
      },
    ],
  },
];

export function getPlaybookBySlug(slug: string): Playbook | undefined {
  return PLAYBOOKS.find((p) => p.slug === slug);
}
