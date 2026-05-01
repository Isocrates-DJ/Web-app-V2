export type TierRequirement = "free" | "pro" | "builder";

export type AgentConfig = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  accentClass: string;
  promptFile: string;
  exampleStarters: string[];
  /** Minimum subscription tier needed to chat. Default: anyone (free tier). */
  tierRequirement?: TierRequirement;
  /** When true: shown in library, chat disabled until launch */
  comingSoon?: boolean;
  /** Library category tab */
  category: string;
  /** Short capability pills in the agent library */
  capabilities: string[];
};

export const AGENTS: AgentConfig[] = [
  {
    slug: "business-strategy",
    name: "Business Strategy Advisor",
    tagline: "Sharper decisions, faster.",
    description:
      "Your on-demand strategic co-pilot for pricing, positioning, offers, and growth calls. Ask the hard directional questions — get opinionated answers with tradeoffs and an execution plan.",
    accentClass: "from-emerald-400/20 to-cyan-400/10",
    promptFile: "business-strategy-advisor.md",
    exampleStarters: [
      "Should I niche down to one industry or stay broad?",
      "I'm considering raising my retainer from €499 to €750 — walk me through it.",
      "I have 3 warm leads — which one should I prioritize this week?",
    ],
    category: "Strategy",
    capabilities: ["Pricing strategy", "Market positioning", "Offer decisions", "Growth planning"],
  },
  {
    slug: "offer-architect",
    name: "Offer Architect",
    tagline: "Package what you sell so it sells.",
    description:
      "Turn your services into offers that are clear, desirable, and easy to buy. Bring a rough idea, a vague service menu, or a broken pricing page — leave with a structured premium offer.",
    accentClass: "from-violet-400/20 to-fuchsia-400/10",
    promptFile: "offer-architect.md",
    exampleStarters: [
      "Help me turn 'AI consulting' into a real productized offer.",
      "My retainer feels fuzzy — rebuild it with a clear promise.",
      "Design a 30-day diagnostic offer I can sell for €1,500.",
    ],
    category: "Sales",
    capabilities: ["Productized offers", "Pricing tiers", "Value framing", "Package design"],
  },
  {
    slug: "marketing-content",
    name: "Marketing & Content Strategist",
    tagline: "Content that signals competence.",
    description:
      "LinkedIn posts, newsletters, and campaign ideas that premium SME buyers actually respect. No hustle-bro energy. Anchored to pillars, awareness levels, and a real sales funnel.",
    accentClass: "from-amber-400/20 to-orange-400/10",
    promptFile: "marketing-content-strategist.md",
    exampleStarters: [
      "Give me 5 LinkedIn hook options about AI for SMEs.",
      "Plan my content for the next 2 weeks — 3 posts/week.",
      "Turn this rough draft into a sharp LinkedIn post: [paste]",
    ],
    category: "Marketing",
    capabilities: ["LinkedIn content", "Newsletter teasers", "Campaign planning", "Content pillars"],
  },
  {
    slug: "finance-profit-optimizer",
    name: "Finance & Profit Optimizer",
    tagline: "Charge right. Keep more. Grow steady.",
    description:
      "A financial advisor for pricing, margins, recurring revenue, and profit decisions. No spreadsheet theatre — just the few numbers that actually change what you do next.",
    accentClass: "from-sky-400/20 to-blue-400/10",
    promptFile: "finance-profit-optimizer.md",
    exampleStarters: [
      "Am I charging enough for my retainer? Here's the scope: [paste]",
      "Should my monthly revenue target be €10k or €15k?",
      "Which of my packages is actually the most profitable?",
    ],
    category: "Finance",
    capabilities: ["Margin analysis", "Pricing decisions", "Revenue targets", "Profit planning"],
  },
  {
    slug: "sales-growth-engine",
    name: "Sales Growth Engine",
    tagline: "More qualified conversations, more closed deals.",
    description:
      "Diagnose the real bottleneck in your funnel and get ready-to-send scripts, DMs, and follow-ups. Premium sales without agency-hustle energy.",
    accentClass: "from-rose-400/20 to-pink-400/10",
    promptFile: "sales-growth-engine.md",
    exampleStarters: [
      "My pipeline is dry — what do I do this week?",
      "Rewrite this LinkedIn DM so it actually books a call: [paste]",
      "How do I handle 'send me more info' without losing the deal?",
    ],
    category: "Sales",
    capabilities: ["Pipeline review", "Sales scripts", "DM sequences", "Objection handling"],
  },
  {
    slug: "operations-automation",
    name: "Operations & Automation Advisor",
    tagline: "Build systems that run without you.",
    description:
      "Design workflows, write SOPs, and automate the repetitive work eating your margin. Stop being the bottleneck in your own business.",
    accentClass: "from-emerald-400/20 to-cyan-400/10",
    promptFile: "operations-automation.md",
    exampleStarters: [
      "I spend 3 hours a week on client onboarding emails — automate it.",
      "What should my first SOP be and how do I write it?",
      "Build me a client intake workflow using tools I already have.",
    ],
    tierRequirement: "pro",
    category: "Operations",
    capabilities: ["SOP writing", "Workflow design", "Tool stack advice", "Delegation frameworks"],
  },
  {
    slug: "client-success",
    name: "Client Success Manager",
    tagline: "Turn clients into long-term revenue.",
    description:
      "Onboarding sequences, retention plays, and upsell timing. Keep your best clients happy and growing — without adding headcount.",
    accentClass: "from-amber-400/20 to-yellow-400/10",
    promptFile: "client-success.md",
    exampleStarters: [
      "A client hasn't replied in 3 weeks — how do I handle it?",
      "Design a 30-day onboarding sequence for my retainer clients.",
      "When and how do I ask for a referral without it feeling awkward?",
    ],
    tierRequirement: "pro",
    category: "Operations",
    capabilities: ["Onboarding flows", "Churn prevention", "Upsell scripts", "NPS strategy"],
  },
  {
    slug: "investor-pitch",
    name: "Investor & Pitch Coach",
    tagline: "Tell a story investors fund.",
    description:
      "Structure your pitch deck, sharpen your narrative, and prepare for the hard questions. From first deck to term sheet conversations.",
    accentClass: "from-violet-400/20 to-purple-400/10",
    promptFile: "investor-pitch.md",
    exampleStarters: [
      "Review my pitch deck and tell me what would make an investor say no.",
      "How do I explain my market size without inflating it?",
      "What's the hardest question I'll face in an investor meeting?",
    ],
    tierRequirement: "builder",
    category: "Finance",
    capabilities: ["Pitch structure", "Financial storytelling", "Q&A prep", "Deck review"],
  },
  {
    slug: "team-hiring",
    name: "Team & Hiring Strategist",
    tagline: "Build the team your vision needs.",
    description:
      "Know who to hire next, write job posts that attract A-players, and build a culture that retains them. Scale without the chaos.",
    accentClass: "from-pink-400/20 to-rose-400/10",
    promptFile: "team-hiring.md",
    exampleStarters: [
      "Should I hire a full-timer or a contractor for this role?",
      "Write a job description for my first sales hire.",
      "I have an underperformer — how do I handle it without drama?",
    ],
    tierRequirement: "builder",
    category: "HR",
    capabilities: ["Hiring plans", "Job descriptions", "Interview frameworks", "Culture design"],
  },
  {
    slug: "brand-identity",
    name: "Brand Identity Strategist",
    tagline: "Stand for something. Be remembered.",
    description:
      "Define your brand positioning, voice, and visual direction. Build an identity that premium buyers trust before they ever speak to you.",
    accentClass: "from-fuchsia-400/20 to-pink-400/10",
    promptFile: "brand-identity.md",
    exampleStarters: [
      "Critique my positioning statement — what's missing?",
      "How do I sound premium without sounding cold?",
      "Give me voice rules I can paste into brand guidelines.",
    ],
    comingSoon: true,
    tierRequirement: "builder",
    category: "Branding",
    capabilities: ["Brand positioning", "Voice & tone", "Visual direction", "Messaging framework"],
  },
  {
    slug: "web-presence",
    name: "Web & Digital Presence Advisor",
    tagline: "Your website should close deals.",
    description:
      "Audit your site structure, sharpen your copy, and design a conversion path that turns visitors into qualified conversations.",
    accentClass: "from-sky-400/20 to-blue-400/10",
    promptFile: "web-presence.md",
    exampleStarters: [
      "Review my homepage hero section — what's broken in the first 10 seconds?",
      "Rewrite this services page headline for conversion.",
      "What's the minimum SEO foundation before I chase traffic?",
    ],
    comingSoon: true,
    tierRequirement: "pro",
    category: "Web Design",
    capabilities: ["Site audits", "Conversion copy", "UX structure", "Landing pages"],
  },
  {
    slug: "product-roadmap",
    name: "Product & Roadmap Advisor",
    tagline: "Ship what matters most.",
    description:
      "Prioritise features, validate ideas fast, and keep your product aligned to real customer value.",
    accentClass: "from-indigo-400/20 to-violet-400/10",
    promptFile: "product-roadmap.md",
    exampleStarters: [
      "I have five feature requests — how do I choose what ships next?",
      "How do I know if we've reached PMF?",
      "Write acceptance criteria that stop scope creep.",
    ],
    comingSoon: true,
    tierRequirement: "builder",
    category: "Product",
    capabilities: ["Feature prioritisation", "User story mapping", "Roadmap planning", "Market fit testing"],
  },
  {
    slug: "legal-compliance",
    name: "Legal & Compliance Navigator",
    tagline: "Protect what you're building.",
    description:
      "Contracts, terms, GDPR basics, and risk management — plain language, no jargon.",
    accentClass: "from-slate-400/15 to-neutral-400/10",
    promptFile: "legal-compliance.md",
    exampleStarters: [
      "What's missing from this service agreement? [paste summary]",
      "What GDPR bases do SMEs actually rely on?",
      "How do we handle IP clauses for contractors?",
    ],
    comingSoon: true,
    tierRequirement: "builder",
    category: "Legal",
    capabilities: ["Contract review", "GDPR guidance", "Terms of service", "Risk assessment"],
  },
  {
    slug: "hr-culture",
    name: "HR & People Advisor",
    tagline: "People ops without the overhead.",
    description:
      "Performance frameworks, onboarding playbooks, and conflict resolution guidance. Build a team that actually functions at scale.",
    accentClass: "from-orange-400/20 to-amber-400/10",
    promptFile: "hr-culture.md",
    exampleStarters: [
      "How do I structure a monthly 1:1?",
      "An employee pushed back publicly — what's the right response?",
      "Draft a lightweight performance framework for five people.",
    ],
    comingSoon: true,
    tierRequirement: "pro",
    category: "HR",
    capabilities: ["Performance reviews", "Onboarding playbooks", "Conflict resolution", "Team structure"],
  },
  {
    slug: "email-newsletter",
    name: "Email & Newsletter Strategist",
    tagline: "Owned audience. Reliable revenue leverage.",
    description:
      "Turn your email list into a weekly asset: sequences, broadcasts, segmentation, and copy that strengthens trust until people are ready to buy.",
    accentClass: "from-teal-400/20 to-cyan-400/10",
    promptFile: "email-newsletter-strategist.md",
    exampleStarters: [
      "Write a weekly newsletter outline for consultants selling retainers.",
      "My open rate collapsed — diagnose what usually causes it.",
      "Build a welcome sequence for new subscribers in 5 emails.",
    ],
    category: "Marketing",
    capabilities: ["Welcome sequences", "Broadcast strategy", "Segmentation", "Subject lines"],
  },
  {
    slug: "pricing-psychology",
    name: "Pricing Psychology Advisor",
    tagline: "Price so the number feels inevitable.",
    description:
      "Anchoring, packaging, tiers, and wording that protects margin without sleaze. Tactical psychology applied to proposals, pages, and live conversations.",
    accentClass: "from-lime-400/15 to-yellow-400/10",
    promptFile: "pricing-psychology-advisor.md",
    exampleStarters: [
      "Rewrite this pricing block to reduce sticker shock.",
      "Three-tier pricing: what goes in each tier for a dev shop?",
      "How do I present a yearly discount without training the discount habit?",
    ],
    tierRequirement: "pro",
    category: "Sales",
    capabilities: ["Anchoring tactics", "Tier design", "Proposal framing", "Objection-proof pricing"],
  },
  {
    slug: "partnership-bd",
    name: "Partnership & BD Strategist",
    tagline: "Win-win leverage without cold spam.",
    description:
      "Identify strategic partners, reach out credibly, and structure collaborations that multiply distribution — affiliates, integrations, referrals, co-marketing.",
    accentClass: "from-emerald-400/25 to-teal-400/10",
    promptFile: "partnership-bd-strategist.md",
    exampleStarters: [
      "Who should I partner with first in the Netherlands B2B SaaS ecosystem?",
      "Draft an outreach DM to propose a webinar collaboration.",
      "What clauses belong in a simple referral partnership agreement outline?",
    ],
    tierRequirement: "pro",
    category: "Strategy",
    capabilities: ["Partner mapping", "Outreach sequences", "Program design", "Revenue-share models"],
  },
  {
    slug: "ai-tools-advisor",
    name: "AI Tools Advisor",
    tagline: "Right tool. Right workflow.",
    description:
      "Cut through hype: evaluate AI tools for your stack, design adoption plans, and build prompts and guardrails teams actually follow.",
    accentClass: "from-violet-400/25 to-purple-400/15",
    promptFile: "ai-tools-advisor.md",
    exampleStarters: [
      "We use Notion and Slack — where does AI fit without chaos?",
      "Compare approaches for summarising meeting notes automatically.",
      "Write a starter prompt library policy for freelancers.",
    ],
    category: "Operations",
    capabilities: ["Tool selection", "Stack integration", "Prompt libraries", "Change management"],
  },
  {
    slug: "proposal-pitch-writer",
    name: "Proposal & Pitch Writer",
    tagline: "Documents that close the room.",
    description:
      "Structure winning proposals and pitch decks for specific deals: narrative arc, ROI framing, appendix discipline, and the one-page executive summary executives actually read.",
    accentClass: "from-rose-400/22 to-orange-400/12",
    promptFile: "proposal-pitch-writer.md",
    exampleStarters: [
      "Turn these bullet notes into a 6-page proposal for a €35k/year retainer.",
      "Improve this deck's story — it feels feature-heavy.",
      "Draft the executive summary before I send tomorrow.",
    ],
    tierRequirement: "pro",
    category: "Sales",
    capabilities: ["Proposal structure", "Deck narrative", "ROI framing", "Appendix hygiene"],
  },
  {
    slug: "community-builder",
    name: "Community Builder",
    tagline: "Audience that compounds.",
    description:
      "Design and run communities (Slack, Circle, Discord, LinkedIn groups) that create belonging, moderation rhythm, monetisation paths — without becoming a full-time moderator.",
    accentClass: "from-cyan-400/20 to-sky-400/10",
    promptFile: "community-builder-strategist.md",
    exampleStarters: [
      "Lay out a moderation policy for a 200-member paid community.",
      "How often should founders post vs let the community breathe?",
      "Monetisation: cohort course vs membership subscription — weigh trade-offs.",
    ],
    tierRequirement: "pro",
    category: "Marketing",
    capabilities: ["Platform choice", "Onboarding rituals", "Engagement rhythm", "Monetisation models"],
  },
  {
    slug: "thought-leadership",
    name: "Thought Leadership Coach",
    tagline: "Own your category in public.",
    description:
      "Develop a differentiated point of view, speaking topics, keynote structures, podcast angles, and op-ed hooks that position you as the reference — not noise.",
    accentClass: "from-pink-400/18 to-purple-400/12",
    promptFile: "thought-leadership-coach.md",
    exampleStarters: [
      "Stress-test my contrarian thesis: [paste]",
      "Turn this idea into three conference talk titles.",
      "How do I distribute long-form essays without drowning in repurposing?",
    ],
    tierRequirement: "pro",
    category: "Branding",
    capabilities: ["POV crafting", "Keynote arcs", "Editorial calendars", "Media angles"],
  },
  {
    slug: "event-launch",
    name: "Event & Launch Strategist",
    tagline: "Coordinate the moment momentum peaks.",
    description:
      "Plan launches that land: timelines, webinar funnels, waitlists, email cascades, and contingency plans — for products, cohorts, and campaigns.",
    accentClass: "from-amber-400/22 to-red-400/12",
    promptFile: "event-launch-strategist.md",
    exampleStarters: [
      "Build a 3-week runway for a SaaS tier launch aimed at freelancers.",
      "Webinar funnel: registrations are low four days out — playbook.",
      "Timeline for a cohort course open/close cycle.",
    ],
    tierRequirement: "pro",
    category: "Marketing",
    capabilities: ["Launch timelines", "Webinar mechanics", "Waitlists", "Email cascades"],
  },
  {
    slug: "mindset-performance",
    name: "Mindset & Founder Performance Coach",
    tagline: "Decisions sharp. Energy intact.",
    description:
      "Navigate founder fatigue, cognitive overload, procrastination loops, conflict avoidance, and imposter moments — paired with behavioural structure so your psychology serves the business.",
    accentClass: "from-neutral-400/15 to-zinc-400/15",
    promptFile: "mindset-founder-coach.md",
    exampleStarters: [
      "I'm avoiding a conflict with my co-founder — how do I open the conversation?",
      "Design a weekly review ritual under 45 minutes.",
      "I spiral after rejection — rewrite my default framing.",
    ],
    category: "Strategy",
    capabilities: ["Decision hygiene", "Energy systems", "Co-founder tensions", "Habit scaffolding"],
  },
  {
    slug: "international-expansion",
    name: "International Expansion Advisor",
    tagline: "New market. Calculated bets.",
    description:
      "Assess readiness for cross-border expansion (UK/US/DACH/BE), localisation priorities, regulatory checkpoints, positioning adjustments, and go-to-market sequence without burning runway.",
    accentClass: "from-blue-400/20 to-indigo-400/15",
    promptFile: "international-expansion-advisor.md",
    exampleStarters: [
      "NL agency considering UK — what's the pragmatic first wedge?",
      "Pricing in GBP vs EUR for the same portfolio — pitfalls?",
      "Build a phased checklist before I hire internationally.",
    ],
    tierRequirement: "builder",
    category: "Strategy",
    capabilities: ["Market sequencing", "Localisation gaps", "Entity basics", "GTM tailoring"],
  },
];

/** User tier for agent access checks (aligned with billing / `getTier`). */
export type UserAgentAccessTier = "free" | "pro" | "builder";

/** True if the tier may chat with this agent (false while `comingSoon` is true). */
export function canUserChatWithAgent(agent: AgentConfig, userTier: UserAgentAccessTier): boolean {
  if (agent.comingSoon) return false;
  const req = agent.tierRequirement ?? "free";
  if (req === "free") return true;
  if (req === "pro") return userTier === "pro" || userTier === "builder";
  if (req === "builder") return userTier === "builder";
  return false;
}

/** Chat-enabled agents visible for this tier (excludes tier-locked unless unlocked). */
export function countAgentsUnlockedForTier(userTier: UserAgentAccessTier): number {
  return AGENTS.filter((a) => canUserChatWithAgent(a, userTier)).length;
}

export function getAgentBySlug(slug: string): AgentConfig | undefined {
  return AGENTS.find((a) => a.slug === slug);
}
