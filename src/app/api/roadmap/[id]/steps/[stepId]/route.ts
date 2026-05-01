import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAgentBySlug } from "@/lib/agents";
import { loadAgentSystemPrompt } from "@/lib/agents/load-prompt";
import { canSendMessage, calcCostUsd } from "@/lib/rate-limit";
import { buildUserContextBlock } from "@/lib/context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ActionSchema = z.object({
  action: z.enum(["complete", "pending", "run"]),
});

async function getStep(stepId: string, roadmapId: string, userId: string) {
  return prisma.roadmapStep.findFirst({
    where: { id: stepId, roadmapId, roadmap: { userId } },
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string; stepId: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const step = await getStep(params.stepId, params.id, user.id);
  if (!step) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { action } = parsed.data;

  // ── Manual status toggle ─────────────────────────────────────────────────
  if (action === "complete") {
    const updated = await prisma.roadmapStep.update({
      where: { id: step.id },
      data: { status: "done", completedAt: new Date() },
    });
    return NextResponse.json({ step: updated });
  }

  if (action === "pending") {
    const updated = await prisma.roadmapStep.update({
      where: { id: step.id },
      data: { status: "pending", completedAt: null, agentOutput: null },
    });
    return NextResponse.json({ step: updated });
  }

  // ── Auto-run via agent ────────────────────────────────────────────────────
  if (action === "run") {
    if (!step.agentSlug || !step.prompt) {
      return NextResponse.json(
        { error: "This step has no agent or prompt configured." },
        { status: 400 },
      );
    }

    const agent = getAgentBySlug(step.agentSlug);
    if (!agent) return NextResponse.json({ error: "Unknown agent" }, { status: 400 });

    const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
    const resolvedModel = step.modelOverride || DEFAULT_MODEL;
    const { allowed, usage } = await canSendMessage(user.id, user.isPro, user.isBuilder, resolvedModel);
    if (!allowed) {
      return NextResponse.json(
        {
          error: usage.tier === "free"
            ? `Free plan weekly budget reached ($${usage.budgetUsd.toFixed(2)}). Upgrade to Pro for more.`
            : `Weekly budget reached ($${usage.spentUsd.toFixed(3)} of $${usage.budgetUsd.toFixed(2)}).`,
          usageLimitHit: true,
          usage,
        },
        { status: 429 },
      );
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Missing API key" }, { status: 500 });

    await prisma.roadmapStep.update({
      where: { id: step.id },
      data: { status: "in-progress" },
    });

    const [basePrompt, contextBlock] = await Promise.all([
      loadAgentSystemPrompt(agent),
      buildUserContextBlock(user.id, agent.slug),
    ]);

    const systemPrompt = contextBlock
      ? `${basePrompt}\n\n---\n\n${contextBlock}`
      : basePrompt;

    const anthropic = new Anthropic({ apiKey });

    // Save the user message to the DB so it counts toward usage
    const conv = await prisma.conversation.create({
      data: {
        userId: user.id,
        agentSlug: agent.slug,
        title: `Roadmap: ${step.title}`,
      },
    });
    await prisma.message.create({
      data: { conversationId: conv.id, userId: user.id, role: "user", content: step.prompt },
    });

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (obj: unknown) =>
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

        let fullReply = "";
        try {
          const response = await anthropic.messages.stream(
            {
              model: resolvedModel,
              max_tokens: resolvedModel.includes("haiku") ? 800 : resolvedModel.includes("opus") ? 2000 : 1500,
              system: systemPrompt,
              messages: [{ role: "user", content: step.prompt! }],
            },
            { headers: { "anthropic-beta": "prompt-caching-2024-07-31" } },
          );

          for await (const event of response) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              fullReply += event.delta.text;
              send({ type: "delta", text: event.delta.text });
            }
          }

          const finalMessage = await response.finalMessage();
          const inputTokens = finalMessage.usage?.input_tokens ?? 0;
          const outputTokens = finalMessage.usage?.output_tokens ?? 0;
          const costUsd = calcCostUsd(resolvedModel, inputTokens, outputTokens);

          await prisma.message.create({
            data: {
              conversationId: conv.id,
              userId: user.id,
              role: "assistant",
              content: fullReply,
              inputTokens,
              outputTokens,
              costUsd,
            },
          });

          await prisma.roadmapStep.update({
            where: { id: step.id },
            data: {
              status: "done",
              agentOutput: fullReply,
              completedAt: new Date(),
            },
          });

          // Auto-advance: if roadmap has autoRun enabled, trigger next step check
          const roadmap = await prisma.roadmap.findUnique({
            where: { id: params.id },
            include: { steps: { orderBy: { order: "asc" } } },
          });
          const nextStep = roadmap?.steps.find(
            (s) => s.status === "pending" && s.order > step.order,
          );

          send({
            type: "done",
            stepId: step.id,
            modelUsed: resolvedModel,
            costUsd,
            nextStepId: roadmap?.autoRun && nextStep ? nextStep.id : null,
          });
        } catch (err) {
          await prisma.roadmapStep.update({
            where: { id: step.id },
            data: { status: "pending" },
          });
          send({ type: "error", message: err instanceof Error ? err.message : "Unknown error" });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
