import { prisma } from "./db";

export type ProfileFields = {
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
};

const PROFILE_LABELS: Array<[keyof ProfileFields, string]> = [
  ["businessName", "Business name"],
  ["oneLiner", "One-liner"],
  ["whatYouSell", "What they sell"],
  ["idealClient", "Ideal client"],
  ["stage", "Stage"],
  ["monthlyRevenue", "Monthly revenue"],
  ["positioning", "Positioning"],
  ["topChallenges", "Top challenges right now"],
  ["goals90Days", "Goals for the next 90 days"],
  ["additionalContext", "Additional context"],
];

export function profileCompletenessPct(profile: ProfileFields | null): number {
  if (!profile) return 0;
  const filled = PROFILE_LABELS.filter(([k]) => {
    const v = profile[k];
    return typeof v === "string" && v.trim().length > 0;
  }).length;
  return Math.round((filled / PROFILE_LABELS.length) * 100);
}

export function formatProfileForPrompt(profile: ProfileFields | null): string | null {
  if (!profile) return null;
  const lines = PROFILE_LABELS.flatMap(([key, label]) => {
    const v = profile[key];
    if (!v || !v.trim()) return [];
    return [`- **${label}:** ${v.trim()}`];
  });
  if (lines.length === 0) return null;
  return ["## User's business context (always apply)\n", ...lines].join("\n");
}

const DOC_EXCERPT_CHARS = 600;
const MAX_DOCS_IN_CONTEXT = 5;

export async function buildUserContextBlock(
  userId: string,
  currentAgentSlug: string,
  workspaceId?: string | null,
): Promise<string> {
  const [userProfile, workspaceRow, decisions, documents] = await Promise.all([
    prisma.businessProfile.findUnique({ where: { userId } }),
    workspaceId
      ? prisma.workspace.findFirst({ where: { id: workspaceId, userId } })
      : Promise.resolve(null),
    prisma.decision.findMany({
      where: { userId, status: "active", ...(workspaceId ? { workspaceId } : {}) },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.businessDocument.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: MAX_DOCS_IN_CONTEXT,
      select: { filename: true, fileType: true, extractedText: true, createdAt: true },
    }),
  ]);

  // Workspace profile fields override user's BusinessProfile when set
  const profile: ProfileFields | null = workspaceRow
    ? {
        businessName: workspaceRow.businessName ?? userProfile?.businessName ?? null,
        oneLiner: workspaceRow.oneLiner ?? userProfile?.oneLiner ?? null,
        whatYouSell: workspaceRow.whatYouSell ?? userProfile?.whatYouSell ?? null,
        idealClient: workspaceRow.idealClient ?? userProfile?.idealClient ?? null,
        stage: workspaceRow.stage ?? userProfile?.stage ?? null,
        monthlyRevenue: workspaceRow.monthlyRevenue ?? userProfile?.monthlyRevenue ?? null,
        positioning: workspaceRow.positioning ?? userProfile?.positioning ?? null,
        topChallenges: workspaceRow.topChallenges ?? userProfile?.topChallenges ?? null,
        goals90Days: workspaceRow.goals90Days ?? userProfile?.goals90Days ?? null,
        additionalContext: workspaceRow.additionalContext ?? userProfile?.additionalContext ?? null,
      }
    : userProfile;

  const sections: string[] = [];

  const profileBlock = formatProfileForPrompt(profile);
  const workspaceLine = workspaceRow
    ? `\n> **Active workspace: ${workspaceRow.name}**${workspaceRow.description ? ` — ${workspaceRow.description}` : ""}`
    : "";

  if (profileBlock) {
    sections.push(profileBlock + workspaceLine);
  } else {
    sections.push(
      "## User's business context\n\nThe user has not filled in their business profile yet. Early in the conversation, ask 2–3 tight questions to understand what they sell, to whom, and their current stage — then suggest they complete their profile so you don't have to re-ask next time." + workspaceLine,
    );
  }

  if (decisions.length > 0) {
    const decisionLines = (decisions as { createdAt: Date; agentSlug: string; title: string; summary: string }[]).map((d) => {
      const when = d.createdAt.toISOString().slice(0, 10);
      const fromThisAgent = d.agentSlug === currentAgentSlug;
      const source = fromThisAgent ? "(you advised)" : `(from ${d.agentSlug})`;
      const summary = d.summary.length > 400 ? d.summary.slice(0, 400) + "…" : d.summary;
      return `- **${d.title}** — ${when} ${source}\n  ${summary.replace(/\n/g, " ")}`;
    });

    sections.push(
      [
        "## Recent decisions from the user's workspace",
        "",
        "These are recommendations the user has explicitly saved across all Eleviq agents. Reference them when relevant, build on them, and avoid contradicting them without calling out the change.",
        "",
        ...decisionLines,
      ].join("\n"),
    );
  }

  if (documents.length > 0) {
    const docLines = (documents as { filename: string; fileType: string; extractedText: string; createdAt: Date }[]).map((doc) => {
      const when = doc.createdAt.toISOString().slice(0, 10);
      const excerpt = doc.extractedText.length > DOC_EXCERPT_CHARS
        ? doc.extractedText.slice(0, DOC_EXCERPT_CHARS) + "…"
        : doc.extractedText;
      return `### ${doc.filename} (${doc.fileType.toUpperCase()}, uploaded ${when})\n\n${excerpt}`;
    });

    sections.push(
      [
        "## User's uploaded business documents",
        "",
        "These are documents the user has uploaded to their profile (business plans, strategies, briefs, etc.). Use them as background context. Reference them by filename when relevant.",
        "",
        ...docLines,
      ].join("\n"),
    );
  }

  return sections.join("\n\n---\n\n");
}
