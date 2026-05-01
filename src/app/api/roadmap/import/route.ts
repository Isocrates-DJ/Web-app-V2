import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AGENTS } from "@/lib/agents";

export const runtime = "nodejs";

const AGENT_SLUGS = AGENTS.map((a) => a.slug);

// ─── Agent name → slug map ────────────────────────────────────────────────────
const AGENT_NAME_MAP: Record<string, string> = {
  "business strategy": "business-strategy",
  "business strategy advisor": "business-strategy",
  "strategy": "business-strategy",
  "offer architect": "offer-architect",
  "offer": "offer-architect",
  "marketing": "marketing-content",
  "marketing content": "marketing-content",
  "marketing & content": "marketing-content",
  "content strategist": "marketing-content",
  "finance": "finance-profit-optimizer",
  "finance & profit": "finance-profit-optimizer",
  "finance profit optimizer": "finance-profit-optimizer",
  "profit optimizer": "finance-profit-optimizer",
  "sales": "sales-growth-engine",
  "sales growth": "sales-growth-engine",
  "sales growth engine": "sales-growth-engine",
  "memory summarizer": "",
  "flow runner": "",
  "project setup": "",
  "alle agents": "",
  "alle": "",
  "—": "",
  "-": "",
};

function inferAgentSlug(agentText: string): string | null {
  const lower = agentText.toLowerCase().trim();
  if (lower in AGENT_NAME_MAP) {
    const slug = AGENT_NAME_MAP[lower];
    return slug || null;
  }
  // Try partial match against real slugs
  const match = AGENT_SLUGS.find((s) => lower.includes(s) || s.includes(lower));
  return match ?? null;
}

// ─── Parse ROADMAP.json TSX format ───────────────────────────────────────────
// The canvas TSX embeds `const phases = [...]` — extract that JSON.
function parseRoadmapTsx(source: string): { title: string; steps: ParsedStep[] } | null {
  // Try to extract the `phases` const array
  const phasesMatch = source.match(/const phases\s*=\s*(\[[\s\S]*?\]);?\s*\n/);
  if (phasesMatch) {
    try {
      const phases: Array<{
        id: string;
        label: string;
        timeframe: string;
        steps: Array<{
          id: string;
          title: string;
          agent: string;
          model: string;
          benefit: string;
          status: string;
          codeHint?: string;
          buildCommand?: string;
          testCommand?: string;
          targetPath?: string;
          writePolicy?: string;
        }>;
      }> = JSON.parse(phasesMatch[1]);

      // Extract title from the H1 in the TSX
      const titleMatch = source.match(/<H1>(.*?)<\/H1>/);
      const title = titleMatch ? titleMatch[1].trim() : "Imported Roadmap";

      const steps: ParsedStep[] = [];
      for (const phase of phases) {
        for (const step of phase.steps) {
          steps.push({
            title: step.title,
            agentSlug: inferAgentSlug(step.agent ?? ""),
            modelOverride: inferModelId(step.model ?? ""),
            benefit: step.benefit ?? null,
            prompt: step.codeHint ? `Implement: ${step.title}\n\nHint: ${step.codeHint}` : `Implement: ${step.title}`,
            buildCommand: step.buildCommand ?? null,
            testCommand: step.testCommand ?? null,
            targetPath: step.targetPath ?? null,
            writePolicy: normalizeWritePolicy(step.writePolicy),
            phaseLabel: phase.label,
            originalStatus: step.status,
          });
        }
      }
      return { title, steps };
    } catch {
      // Fall through to text-based parsing
    }
  }

  return null;
}

// ─── Parse plain-text TSX / canvas files ─────────────────────────────────────
// Looks for table rows, step lists, heading patterns typical in strategy documents.
function parseTextBased(source: string): { title: string; steps: ParsedStep[] } | null {
  const steps: ParsedStep[] = [];

  // Try to find a title
  const titlePatterns = [
    /export default function \w+\(\)[\s\S]{0,200}?<H1>([\s\S]*?)<\/H1>/,
    /<H1>([\s\S]*?)<\/H1>/,
    /title['":\s]+"([^"]+)"/,
    /## (.*)/,
    /# (.*)/,
  ];
  let title = "Imported Roadmap";
  for (const p of titlePatterns) {
    const m = source.match(p);
    if (m) { title = m[1].replace(/<[^>]+>/g, "").trim(); break; }
  }

  // Pattern 1: rows in Table component — ["status", "title", "agent", "model", "benefit"]
  // e.g. ["Gereed", "BusinessDocument model in Prisma", "—", "—", "Fundament..."]
  const rowPattern = /\[\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\]/g;
  let match;
  while ((match = rowPattern.exec(source)) !== null) {
    const [, status, stepTitle, agent, model, benefit] = match;
    // Skip header rows
    if (stepTitle.toLowerCase() === "stap" || stepTitle.toLowerCase() === "step" || stepTitle.toLowerCase() === "actie") continue;
    steps.push({
      title: stepTitle.trim(),
      agentSlug: inferAgentSlug(agent),
      modelOverride: inferModelId(model),
      benefit: benefit.trim() || null,
      prompt: `Implement: ${stepTitle.trim()}`,
      buildCommand: null,
      testCommand: null,
      targetPath: null,
      writePolicy: "restricted",
      phaseLabel: null,
      originalStatus: status.toLowerCase() === "gereed" ? "done" : "pending",
    });
  }

  if (steps.length > 0) return { title, steps };

    // Pattern 2: ordered list items "1. Step title" or "- Step title"
  const listPattern = /^(?:\d+\.|[-*])\s+(.+)$/gm;
  while ((match = listPattern.exec(source)) !== null) {
    const line = match[1].trim();
    if (line.length < 5 || line.length > 300) continue;
    steps.push({
      title: line,
      agentSlug: null,
      modelOverride: null,
      benefit: null,
      prompt: `Work on: ${line}`,
      buildCommand: null,
      testCommand: null,
      targetPath: null,
      writePolicy: "restricted",
      phaseLabel: null,
      originalStatus: "pending",
    });
  }

  return steps.length > 0 ? { title, steps } : null;
}

// ─── Model string → Anthropic model ID ───────────────────────────────────────
function inferModelId(modelText: string): string | null {
  const lower = modelText.toLowerCase().trim();
  if (!lower || lower === "—" || lower === "-" || lower === "alle" || lower === "mixed") return null;
  if (lower.includes("opus")) return "claude-opus-4-7";
  if (lower.includes("haiku")) return "claude-haiku-3-5";
  if (lower.includes("sonnet")) return "claude-sonnet-4-6";
  return null;
}

type ParsedStep = {
  title: string;
  agentSlug: string | null;
  modelOverride: string | null;
  benefit: string | null;
  prompt: string;
  buildCommand: string | null;
  testCommand: string | null;
  targetPath: string | null;
  writePolicy: "restricted" | "workspace" | "full";
  phaseLabel: string | null;
  originalStatus: string;
};

function normalizeWritePolicy(value: unknown): "restricted" | "workspace" | "full" {
  const v = typeof value === "string" ? value.toLowerCase().trim() : "";
  if (v === "workspace" || v === "full") return v;
  return "restricted";
}

// ─── Main parse entry point ───────────────────────────────────────────────────
function parseTsxSource(source: string): { title: string; steps: ParsedStep[] } | null {
  return parseRoadmapTsx(source) ?? parseTextBased(source);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = file.name.toLowerCase();
  if (!ext.endsWith(".tsx") && !ext.endsWith(".ts") && !ext.endsWith(".json")) {
    return NextResponse.json(
      { error: "Only .tsx, .ts, or .json files are supported for roadmap import." },
      { status: 400 },
    );
  }

  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large (max 2 MB)" }, { status: 400 });
  }

  const source = await file.text();

  // Try JSON roadmap format first (ROADMAP.json)
  if (ext.endsWith(".json")) {
    try {
      const json = JSON.parse(source);
      if (json.phases && Array.isArray(json.phases)) {
        const steps: ParsedStep[] = [];
        for (const phase of json.phases) {
          for (const step of phase.steps ?? []) {
            steps.push({
              title: step.title,
              agentSlug: inferAgentSlug(step.agent ?? ""),
              modelOverride: inferModelId(step.model ?? ""),
              benefit: step.benefit ?? null,
              prompt: step.codeHint ? `Implement: ${step.title}\n\nHint: ${step.codeHint}` : `Implement: ${step.title}`,
              buildCommand: typeof step.buildCommand === "string" ? step.buildCommand : null,
              testCommand: typeof step.testCommand === "string" ? step.testCommand : null,
              targetPath: typeof step.targetPath === "string" ? step.targetPath : null,
              writePolicy: normalizeWritePolicy(step.writePolicy),
              phaseLabel: phase.label,
              originalStatus: step.status ?? "pending",
            });
          }
        }
        const roadmap = await createRoadmap(user.id, json.title ?? file.name, steps);
        return NextResponse.json({ roadmap, stepsImported: steps.length }, { status: 201 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid JSON file" }, { status: 422 });
    }
  }

  const parsed = parseTsxSource(source);
  if (!parsed || parsed.steps.length === 0) {
    return NextResponse.json(
      { error: "Could not extract roadmap steps from this file. Make sure it's a canvas TSX generated by ELEVIQ or contains a list/table of steps." },
      { status: 422 },
    );
  }

  const roadmap = await createRoadmap(user.id, parsed.title, parsed.steps);
  return NextResponse.json({ roadmap, stepsImported: parsed.steps.length }, { status: 201 });
}

async function createRoadmap(userId: string, title: string, steps: ParsedStep[]) {
  return prisma.roadmap.create({
    data: {
      userId,
      title: title.slice(0, 200),
      description: `Imported ${steps.length} steps from file`,
      steps: {
        create: steps.map((s, i) => ({
          order: i + 1,
          title: s.title.slice(0, 300),
          agentSlug: s.agentSlug ?? null,
          modelOverride: s.modelOverride ?? null,
          prompt: s.prompt?.slice(0, 4000) ?? null,
          benefit: s.benefit?.slice(0, 300) ?? null,
          buildCommand: s.buildCommand?.slice(0, 300) ?? null,
          testCommand: s.testCommand?.slice(0, 300) ?? null,
          targetPath: s.targetPath?.slice(0, 500) ?? null,
          writePolicy: s.writePolicy,
          status: s.originalStatus === "done" ? "done" : "pending",
          completedAt: s.originalStatus === "done" ? new Date() : null,
        })),
      },
    },
    include: { steps: { orderBy: { order: "asc" } } },
  });
}
