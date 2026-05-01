import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAgentBySlug } from "@/lib/agents";
import { DecisionList } from "@/components/DecisionList";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function DecisionsPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const tr = t(locale);

  const decisions = await prisma.decision.findMany({
    where: { userId: user.id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const enriched = decisions.map((d) => ({
    id: d.id,
    title: d.title,
    summary: d.summary,
    status: d.status,
    agentSlug: d.agentSlug,
    agentName: getAgentBySlug(d.agentSlug)?.name ?? d.agentSlug,
    conversationId: d.conversationId,
    reviewAt: d.reviewAt ? d.reviewAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-col gap-3">
        <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
          <span className="h-1.5 w-1.5 bg-accent" />
          {tr.decisions.kicker(decisions.length)}
        </div>
        <h1 className="text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
          {tr.decisions.headline}
        </h1>
        <p className="max-w-2xl text-ink-300">{tr.decisions.intro}</p>
      </div>

      {decisions.length === 0 ? (
        <div className="relative mt-10 border border-white/10 bg-ink-900/40 p-12 text-center">
          <span aria-hidden className="absolute left-0 top-0 h-3 w-3 border-l border-t border-accent/60" />
          <span aria-hidden className="absolute right-0 top-0 h-3 w-3 border-r border-t border-accent/60" />
          <span aria-hidden className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-accent/60" />
          <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-accent/60" />
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            {tr.decisions.emptyKicker}
          </div>
          <h2 className="mt-3 text-lg font-semibold tracking-tight text-ink-50">
            {tr.decisions.emptyTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-300">
            {tr.decisions.emptyBodyBefore}{" "}
            <span className="border border-white/10 bg-white/5 px-1.5 py-0.5 text-ink-100">
              {tr.chat.saveAsDecision}
            </span>{" "}
            {tr.decisions.emptyBodyAfter}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-block bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
          >
            {tr.decisions.startConversation}
          </Link>
        </div>
      ) : (
        <DecisionList decisions={enriched} />
      )}
    </div>
  );
}
