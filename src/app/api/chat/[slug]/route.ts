import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam, TextBlockParam } from "@anthropic-ai/sdk/resources/messages";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAgentBySlug, canUserChatWithAgent, type UserAgentAccessTier } from "@/lib/agents";
import { loadAgentSystemPrompt } from "@/lib/agents/load-prompt";
import { canSendMessage, calcCostUsd } from "@/lib/rate-limit";
import { buildUserContextBlock } from "@/lib/context";
import { getActiveWorkspace } from "@/lib/workspace";
import { selectModel, getMaxTokensForModel, MODEL_OPTIONS, type ModelName } from "@/lib/agents/model-router";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ImageSchema = z.object({
  data: z.string(),
  mediaType: z.enum(["image/jpeg", "image/png", "image/gif", "image/webp"]),
});

const ChatSchema = z.object({
  conversationId: z.string().nullish(),
  message: z.string().min(1).max(8000),
  modelOverride: z.string().optional(),
  images: z.array(ImageSchema).max(4).optional(),
});

const MAX_HISTORY_MESSAGES = 30;

function buildCachedSystemBlocks(
  basePrompt: string,
  contextBlock: string | null,
): Anthropic.Messages.TextBlockParam[] {
  const blocks: TextBlockParam[] = [
    {
      type: "text",
      text: basePrompt,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      cache_control: { type: "ephemeral" } as any,
    },
  ];

  if (contextBlock) {
    blocks.push({
      type: "text",
      text: contextBlock,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      cache_control: { type: "ephemeral" } as any,
    });
  }

  return blocks;
}

export async function POST(
  request: Request,
  { params }: { params: { slug: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agent = getAgentBySlug(params.slug);
  if (!agent) return NextResponse.json({ error: "Unknown agent" }, { status: 404 });

  const userTier: UserAgentAccessTier = user.isBuilder ? "builder" : user.isPro ? "pro" : "free";
  if (!canUserChatWithAgent(agent, userTier)) {
    return NextResponse.json(
      { error: "You do not have access to chat with this specialist yet." },
      { status: 403 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ChatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  // Use modelOverride only if it's in the user's allowed list for their tier
  const allowedModels = MODEL_OPTIONS[userTier];
  const override = parsed.data.modelOverride;
  const selectedModel: ModelName =
    override && allowedModels.includes(override as ModelName)
      ? (override as ModelName)
      : selectModel(agent.slug, parsed.data.message, userTier);

  const maxTokens = getMaxTokensForModel(selectedModel);

  const { allowed, usage } = await canSendMessage(user.id, user.isPro, user.isBuilder, selectedModel);
  if (!allowed) {
    const resetDate = usage.periodEnd.toLocaleDateString("en-GB", { weekday: "long", month: "short", day: "numeric" });
    return NextResponse.json(
      {
        error: usage.tier === "free"
          ? `Free plan weekly budget reached ($${usage.budgetUsd.toFixed(2)}). Upgrade to Pro for more.`
          : `Weekly budget reached ($${usage.spentUsd.toFixed(3)} of $${usage.budgetUsd.toFixed(2)}). Resets ${resetDate}.`,
        usage,
      },
      { status: 429 },
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Server missing ANTHROPIC_API_KEY." }, { status: 500 });

  const activeWorkspace = await getActiveWorkspace(user.id);
  const activeWorkspaceId = activeWorkspace?.id ?? null;

  let conversation = parsed.data.conversationId
    ? await prisma.conversation.findFirst({
        where: { id: parsed.data.conversationId, userId: user.id, agentSlug: agent.slug },
      })
    : null;

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        userId: user.id,
        agentSlug: agent.slug,
        title: parsed.data.message.slice(0, 80),
        ...(activeWorkspaceId ? { workspaceId: activeWorkspaceId } : {}),
      },
    });
  }

  // Save user message as text (images are not persisted — too large for SQLite and
  // not needed for re-display; the AI gets them injected on the current turn only)
  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      userId: user.id,
      role: "user",
      content: parsed.data.message,
    },
  });

  const history = (
    await prisma.message.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "desc" },
      take: MAX_HISTORY_MESSAGES,
    })
  ).reverse();

  const [basePrompt, contextBlock] = await Promise.all([
    loadAgentSystemPrompt(agent),
    buildUserContextBlock(user.id, agent.slug, activeWorkspaceId),
  ]);

  const systemBlocks = buildCachedSystemBlocks(basePrompt, contextBlock);

  const anthropic = new Anthropic({ apiKey });

  const incomingImages = parsed.data.images ?? [];

  // Build messages: inject images into the last user turn if any were attached
  const apiMessages: MessageParam[] = history.map((m, i) => {
    const isCurrentUserTurn = i === history.length - 1 && m.role === "user";
    if (isCurrentUserTurn && incomingImages.length > 0) {
      return {
        role: "user",
        content: [
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ...incomingImages.map((img) => ({
            type: "image" as const,
            source: { type: "base64" as const, media_type: img.mediaType, data: img.data },
          })),
          { type: "text" as const, text: m.content },
        ],
      };
    }
    return { role: m.role as "user" | "assistant", content: m.content };
  });

  const encoder = new TextEncoder();
  const convId = conversation.id;
  let fullReply = "";

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

      send({ type: "start", conversationId: convId });

      try {
        const response = await anthropic.messages.stream(
          {
            model: selectedModel,
            max_tokens: maxTokens,
            system: systemBlocks,
            messages: apiMessages,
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
        const costUsd = calcCostUsd(selectedModel, inputTokens, outputTokens);

        await prisma.message.create({
          data: {
            conversationId: convId,
            userId: user.id,
            role: "assistant",
            content: fullReply,
            inputTokens,
            outputTokens,
            costUsd,
          },
        });

        send({ type: "done", costUsd });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        send({ type: "error", message });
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

export async function GET(
  request: Request,
  { params }: { params: { slug: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agent = getAgentBySlug(params.slug);
  if (!agent) return NextResponse.json({ error: "Unknown agent" }, { status: 404 });

  const url = new URL(request.url);
  const conversationId = url.searchParams.get("conversationId");

  if (conversationId) {
    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: user.id, agentSlug: agent.slug },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!conversation) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ conversation });
  }

  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id, agentSlug: agent.slug },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ conversations });
}
