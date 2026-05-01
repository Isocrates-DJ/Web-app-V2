import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canUserChatWithAgent, getAgentBySlug, AGENTS } from "@/lib/agents";
import { getTier, getUsage } from "@/lib/rate-limit";
import { ChatWindow } from "@/components/ChatWindow";
import { getPlaybookBySlug } from "@/lib/playbooks";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

type PageProps = {
  params: { slug: string };
  searchParams: { c?: string; starter?: string; playbook?: string; step?: string };
};

export default async function AgentChatPage({ params, searchParams }: PageProps) {
  const user = await requireUser();
  const tier = getTier(user);
  const agent = getAgentBySlug(params.slug);
  if (!agent) notFound();
  if (!canUserChatWithAgent(agent, tier)) {
    redirect(agent.comingSoon ? "/dashboard/agent-library" : "/pricing");
  }

  const locale = await getLocale();
  const tr = t(locale);

  const [conversations, usage, initialConversation] = await Promise.all([
    prisma.conversation.findMany({
      where: { userId: user.id, agentSlug: agent.slug },
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
    getUsage(user.id, user.isPro),
    searchParams.c
      ? prisma.conversation.findFirst({
          where: { id: searchParams.c, userId: user.id, agentSlug: agent.slug },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        })
      : Promise.resolve(null),
  ]);

  const agentIndex = AGENTS.findIndex((a) => a.slug === agent.slug);
  const agentCode = String(agentIndex + 1).padStart(2, "0");

  const playbook = searchParams.playbook ? getPlaybookBySlug(searchParams.playbook) : undefined;
  const playbookStep = Math.max(1, Number(searchParams.step ?? "1") || 1);
  const activePlaybook =
    playbook && playbook.agentSlug === agent.slug
      ? {
          slug: playbook.slug,
          code: playbook.code,
          title: playbook.title,
          steps: playbook.steps.map((s) => s.prompt),
          initialStep: playbookStep,
        }
      : null;

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-7xl">
      <aside className="hidden w-72 flex-shrink-0 flex-col border-r border-white/5 px-5 py-6 md:flex">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition hover:text-accent"
        >
          <span aria-hidden>←</span>
          {tr.agents.allAgents}
        </Link>

        <div className="mb-5">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            {tr.agents.agentLabel} · {agentCode}
          </div>
          {(() => {
            const ad = tr.agentsData[agent.slug as keyof typeof tr.agentsData] ?? agent;
            return (
              <>
                <h2 className="mt-2 text-base font-semibold leading-tight tracking-tight text-ink-50">
                  {ad.name}
                </h2>
                <p className="mt-1 text-xs font-medium text-accent">{ad.tagline}</p>
              </>
            );
          })()}
        </div>

        <Link
          href={`/dashboard/agents/${agent.slug}`}
          className="mb-3 flex items-center justify-center gap-2 border border-white/10 bg-white/[0.02] py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-100 transition hover:border-accent/60 hover:text-accent"
        >
          <span aria-hidden>+</span>
          {tr.agents.newConversation}
        </Link>
        <Link
          href="/dashboard/playbooks"
          className="mb-6 flex items-center justify-center gap-2 py-2 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink-400 transition hover:text-accent"
        >
          <span aria-hidden>⟶</span>
          {tr.agents.runPlaybook}
        </Link>

        <div className="mb-3 flex items-center gap-2 px-1 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
          {tr.agents.history}
          <span aria-hidden className="h-px flex-1 bg-white/10" />
          <span className="tabular-nums">{conversations.length}</span>
        </div>
        <div className="flex-1 space-y-px overflow-y-auto">
          {conversations.length === 0 && (
            <p className="px-1 text-xs text-ink-500">{tr.agents.noHistory}</p>
          )}
          {conversations.map((c) => {
            const isActive = c.id === searchParams.c;
            return (
              <Link
                key={c.id}
                href={`/dashboard/agents/${agent.slug}?c=${c.id}`}
                className={`group flex items-center gap-2 truncate px-3 py-2 text-sm transition ${
                  isActive
                    ? "bg-white/[0.06] text-ink-50"
                    : "text-ink-300 hover:bg-white/[0.02] hover:text-ink-100"
                }`}
              >
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 flex-shrink-0 transition ${
                    isActive ? "bg-accent" : "bg-white/10 group-hover:bg-white/30"
                  }`}
                />
                <span className="truncate">
                  {c.title ?? tr.agents.untitledConversation}
                </span>
              </Link>
            );
          })}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <ChatWindow
          agentSlug={agent.slug}
          agentName={agent.name}
          agentTagline={agent.tagline}
          starters={agent.exampleStarters}
          initialConversationId={initialConversation?.id ?? null}
          initialMessages={
            initialConversation?.messages.map((m) => ({
              role: m.role as "user" | "assistant",
              content: m.content,
            })) ?? []
          }
          initialInput={!initialConversation ? (searchParams.starter ?? "") : ""}
          isPro={user.isPro}
          isBuilder={user.isBuilder}
          usage={{ used: usage.used, limit: usage.limit }}
          playbook={activePlaybook}
        />
      </div>
    </div>
  );
}
