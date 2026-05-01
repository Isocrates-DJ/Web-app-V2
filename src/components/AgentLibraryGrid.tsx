"use client";

import { useState } from "react";
import Link from "next/link";
import { AGENTS } from "@/lib/agents";

type Tier = "free" | "pro" | "builder";

type LibraryAgent = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  status: "available" | "pro" | "builder" | "coming-soon";
  capabilities: string[];
};

function toLibraryAgent(a: (typeof AGENTS)[number]): LibraryAgent {
  let status: LibraryAgent["status"] = "available";
  if (a.comingSoon) status = "coming-soon";
  else if (a.tierRequirement === "pro") status = "pro";
  else if (a.tierRequirement === "builder") status = "builder";

  return {
    slug: a.slug,
    name: a.name,
    tagline: a.tagline,
    description: a.description,
    category: a.category,
    status,
    capabilities: a.capabilities,
  };
}

const ALL_LIBRARY: LibraryAgent[] = AGENTS.map(toLibraryAgent);

const CATEGORIES = [
  "All",
  "Strategy",
  "Marketing",
  "Sales",
  "Finance",
  "Operations",
  "HR",
  "Branding",
  "Web Design",
  "Product",
  "Legal",
] as const;

type Category = (typeof CATEGORIES)[number];

function canAccess(status: LibraryAgent["status"], tier: Tier): boolean {
  if (status === "available") return true;
  if (status === "pro") return tier === "pro" || tier === "builder";
  if (status === "builder") return tier === "builder";
  return false;
}

function StatusBadge({ status, tier }: { status: LibraryAgent["status"]; tier: Tier }) {
  const accessible = canAccess(status, tier);
  if (status === "available")
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-accent">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        Available
      </span>
    );
  if (status === "coming-soon")
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-ink-500">
        <span className="h-1.5 w-1.5 rounded-full bg-ink-600" />
        Coming soon
      </span>
    );
  if (accessible)
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-accent">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        {status === "builder" ? "Builder" : "Pro"} · Unlocked
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.62rem] font-medium uppercase tracking-[0.18em] text-accent/60">
      <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="2" y="5" width="8" height="6" rx="0.5" />
        <path d="M4 5V3.5a2 2 0 014 0V5" />
      </svg>
      Requires {status === "builder" ? "Builder" : "Pro"}
    </span>
  );
}

function AgentCard({
  agent,
  tier,
  idx,
  activeWorkspaceId,
}: {
  agent: LibraryAgent;
  tier: Tier;
  idx: number;
  activeWorkspaceId: string | null;
}) {
  const accessible = canAccess(agent.status, tier);
  const isComingSoon = agent.status === "coming-soon";
  const num = String(idx + 1).padStart(2, "0");

  const cardBody = (
    <div
      className={`group relative flex h-full flex-col bg-ink-950 p-7 transition ${
        accessible && !isComingSoon
          ? "cursor-pointer hover:bg-ink-900/70"
          : "cursor-default opacity-70"
      }`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute right-5 top-3 select-none text-[5.5rem] font-semibold leading-none tracking-tighter text-white/[0.025] tabular-nums transition group-hover:text-accent/[0.07]"
      >
        {num}
      </span>

      <div className="flex items-center justify-between">
        <span className="text-[0.62rem] font-medium uppercase tracking-[0.22em] text-ink-500">
          {agent.category} · {num}
        </span>
        <span
          aria-hidden
          className={`h-2 w-2 transition ${
            accessible && !isComingSoon ? "bg-white/10 group-hover:bg-accent" : "bg-white/5"
          }`}
        />
      </div>

      <div className="mt-5">
        <StatusBadge status={agent.status} tier={tier} />
      </div>

      <div className="relative mt-4 flex-1">
        <h2 className="text-base font-semibold leading-tight tracking-tight text-ink-50">
          {agent.name}
        </h2>
        <p className="mt-1 text-sm font-medium text-accent">{agent.tagline}</p>
        <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-ink-300">
          {agent.description}
        </p>

        {agent.capabilities.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {agent.capabilities.map((cap) => (
              <span
                key={cap}
                className="border border-white/8 bg-white/[0.025] px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.12em] text-ink-500"
              >
                {cap}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        {isComingSoon ? (
          <span className="text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink-600">
            Notify me when available
          </span>
        ) : accessible ? (
          <span className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition group-hover:text-accent">
            Start conversation
            <span aria-hidden className="transition group-hover:translate-x-0.5">
              →
            </span>
          </span>
        ) : (
          <Link
            href="/pricing"
            onClick={(e) => e.stopPropagation()}
            className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-accent/60 transition hover:text-accent"
          >
            Upgrade to unlock →
          </Link>
        )}

        {activeWorkspaceId && accessible && !isComingSoon && (
          <span className="text-[0.6rem] font-medium uppercase tracking-[0.12em] text-ink-600 transition group-hover:text-ink-400">
            Workspace ready
          </span>
        )}
      </div>
    </div>
  );

  if (accessible && !isComingSoon) {
    return (
      <Link href={`/dashboard/agents/${agent.slug}`} className="block h-full">
        {cardBody}
      </Link>
    );
  }
  return <div className="h-full">{cardBody}</div>;
}

export function AgentLibraryGrid({
  tier,
  activeWorkspaceId,
}: {
  tier: Tier;
  activeWorkspaceId: string | null;
}) {
  const [category, setCategory] = useState<Category>("All");

  const filtered =
    category === "All"
      ? ALL_LIBRARY
      : ALL_LIBRARY.filter((a) => a.category === category);

  return (
    <div className="mt-10">
      <div className="flex flex-wrap gap-1 border-b border-white/5 pb-5">
        {CATEGORIES.map((cat) => {
          const count =
            cat === "All"
              ? ALL_LIBRARY.length
              : ALL_LIBRARY.filter((a) => a.category === cat).length;
          if (count === 0) return null;
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.15em] transition ${
                category === cat
                  ? "bg-accent text-ink-950"
                  : "border border-white/10 text-ink-400 hover:border-white/20 hover:text-ink-200"
              }`}
            >
              {cat}
              <span
                className={`ml-1.5 tabular-nums ${
                  category === cat ? "text-ink-950/60" : "text-ink-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
        <span className="ml-auto self-center text-[0.65rem] text-ink-600">
          {filtered.length} agent{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="mt-px grid gap-px bg-white/5 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((agent) => (
          <AgentCard
            key={agent.slug}
            agent={agent}
            tier={tier}
            idx={ALL_LIBRARY.indexOf(agent)}
            activeWorkspaceId={activeWorkspaceId}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8 py-16 text-center text-sm text-ink-500">
          No agents in this category yet.
        </div>
      )}
    </div>
  );
}
