import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTier } from "@/lib/rate-limit";
import { getActiveWorkspaceId, getActiveWorkspace } from "@/lib/workspace";
import { AGENTS, countAgentsUnlockedForTier } from "@/lib/agents";
import { AgentLibraryGrid } from "@/components/AgentLibraryGrid";

export const metadata = { title: "Agent Library — ELEVIQ" };

export default async function AgentLibraryPage() {
  const user = await requireUser();
  const tier = getTier(user);
  const activeWorkspaceId = getActiveWorkspaceId();
  const activeWorkspace = activeWorkspaceId
    ? await getActiveWorkspace(user.id)
    : null;
  const chatable = countAgentsUnlockedForTier(tier);

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Header */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            Agent Library
          </div>
          <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
            Your AI Workforce
          </h1>
          <p className="mt-2 max-w-xl text-ink-300">
            Specialised agents for every area of your business. Each one is briefed on your workspace context and ready to work.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 md:items-end">
          {activeWorkspace ? (
            <div className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/5 px-3 py-1.5 text-xs text-ink-200">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Active: <span className="font-medium text-accent">{activeWorkspace.name}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-ink-400">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Personal workspace
            </div>
          )}
          {tier === "free" && (
            <Link
              href="/pricing"
              className="bg-accent px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
            >
              Unlock more agents →
            </Link>
          )}
        </div>
      </div>

      {/* Plan badge */}
      <div className="mt-8 flex items-center gap-3">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
            tier === "builder"
              ? "border-accent/30 bg-accent/5 text-accent"
              : tier === "pro"
              ? "border-accent/30 bg-accent/5 text-accent"
              : "border-white/10 bg-white/[0.03] text-ink-400"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              tier === "builder" ? "bg-accent" : tier === "pro" ? "bg-accent" : "bg-ink-500"
            }`}
          />
          <span className="capitalize">{tier} plan</span>
        </div>
        <span className="text-xs text-ink-500">
          {`${chatable} specialist${chatable !== 1 ? "s" : ""} ready to chat on your plan · ${AGENTS.length} total in the library`}
        </span>
      </div>

      <AgentLibraryGrid tier={tier} activeWorkspaceId={activeWorkspaceId} />

      {/* Upgrade nudge */}
      {tier !== "builder" && (
        <div className="mt-14 border border-accent/30 bg-accent/5 p-6">
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            {tier === "free" ? "Upgrade to Pro or Builder" : "Upgrade to Builder"}
          </div>
          <h3 className="mt-2 text-lg font-semibold tracking-tight text-ink-50">
            {tier === "free"
              ? "Unlock specialised agents for every business function"
              : "Get your full strategic team with Builder"}
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-ink-300">
            {tier === "free"
              ? "Pro adds operations, retention, BD, launches, proposals, pricing psychology — and launches soon tie in Web & HR Ops. Builder adds fundraising, hiring at scale, international expansion — and Brand, Legal, and Product roadmap when those go live."
              : "Builder adds Investor Pitch, scaling teams & hiring, international expansion — plus roadmap, brand identity, legal depth — and 3 workspaces."}
          </p>
          <Link
            href="/pricing"
            className="mt-5 inline-block bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
          >
            See pricing →
          </Link>
        </div>
      )}
    </div>
  );
}
