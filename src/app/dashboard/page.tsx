import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUsage } from "@/lib/rate-limit";
import { AGENTS } from "@/lib/agents";
import { prisma } from "@/lib/db";
import { profileCompletenessPct } from "@/lib/context";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function DashboardPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const tr = t(locale);
  const [usage, profile, decisionCount] = await Promise.all([
    getUsage(user.id, user.isPro, user.isBuilder),
    prisma.businessProfile.findUnique({ where: { userId: user.id } }),
    prisma.decision.count({ where: { userId: user.id, status: { not: "abandoned" } } }),
  ]);
  const profilePct = profileCompletenessPct(profile);
  const usageLeftPct = Math.max(0, 100 - usage.percentUsed);
  const resetDay = usage.periodEnd.toLocaleDateString(locale, { weekday: "long", month: "short", day: "numeric" });
  const greeting = user.name
    ? tr.dashboard.welcomeBack(user.name.split(" ")[0])
    : tr.dashboard.welcomeBackAnon;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      {/* Header */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            {tr.dashboard.kicker} · {user.isPro ? "PRO" : "FREE"}
          </div>
          <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
            {greeting}
          </h1>
          <p className="mt-2 text-ink-300">{tr.dashboard.intro}</p>
        </div>
        {!user.isPro && (
          <Link
            href="/pricing"
            className="self-start bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
          >
            {tr.common.upgradeToPro} →
          </Link>
        )}
      </div>

      {/* Stat row */}
      <div className="mt-10 grid gap-px bg-white/5 md:grid-cols-3">
        <StatCard
          code="U-01"
          label="Weekly usage left"
          value={`${usageLeftPct}%`}
          suffix="remaining"
          meta={`Resets ${resetDay}`}
          barPct={usageLeftPct}
          barColor={usageLeftPct <= 10 ? "bg-state-error" : usageLeftPct <= 30 ? "bg-accent" : undefined}
        />
        <StatCard
          code="P-02"
          label={tr.dashboard.businessProfile}
          value={`${profilePct}%`}
          suffix={tr.dashboard.complete}
          meta={tr.dashboard.edit}
          href="/dashboard/profile"
          barPct={profilePct}
        />
        <StatCard
          code="D-03"
          label={tr.dashboard.decisionsSaved}
          value={`${decisionCount}`}
          suffix={decisionCount === 1 ? tr.dashboard.recommendation : tr.dashboard.recommendations}
          meta={tr.dashboard.openLog}
          href="/dashboard/decisions"
          footnote={tr.dashboard.decisionsFooter}
        />
      </div>

      {/* Performance module entry — mirrors the agent-card visual language so it
          reads as a first-class module rather than another stat. */}
      <Link
        href="/dashboard/performance"
        className="group relative mt-10 block bg-ink-950/80 backdrop-blur-sm p-7 transition hover:bg-ink-900/70"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute right-5 top-3 select-none text-[5.5rem] font-semibold leading-none tracking-tighter text-white/[0.03] tabular-nums transition group-hover:text-accent/10"
        >
          M
        </span>

        <div className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
              <span className="h-1.5 w-1.5 bg-accent" />
              Module · Performance
            </span>
            <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink-50">
              Your business, every channel, one read.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-ink-300">
              Site analytics, search, social, brand mentions, and reviews — synced automatically into one dashboard.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition group-hover:text-accent">
              Open dashboard
              <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
            </div>
          </div>

          <ul className="grid grid-cols-2 gap-px bg-white/5">
            {(
              [
                ["Website", "Sessions, pages, conversions"],
                ["Search", "Queries, clicks, position"],
                ["Social", "Followers, reach, engagement"],
                ["Mentions", "Web mentions + sentiment"],
                ["Reviews", "Google rating + reviews"],
                ["Alerts", "Auto-flagged drops & wins"],
              ] as const
            ).map(([label, desc]) => (
              <li key={label} className="bg-ink-950/60 p-3">
                <div className="text-[0.65rem] uppercase tracking-[0.22em] text-ink-500">
                  {label}
                </div>
                <div className="mt-1 text-xs text-ink-300">{desc}</div>
              </li>
            ))}
          </ul>
        </div>
      </Link>

      {/* Profile nudge */}
      {profilePct < 50 && (
        <div className="relative mt-6 flex flex-wrap items-center justify-between gap-4 border border-accent/30 bg-accent/5 p-5">
          <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            {tr.dashboard.nextMove}
          </div>
            <h3 className="mt-2 text-base font-semibold tracking-tight text-ink-50">
              {tr.dashboard.profileNudgeTitle}
            </h3>
            <p className="mt-1 text-sm text-ink-300">{tr.dashboard.profileNudgeBody}</p>
          </div>
          <Link
            href="/dashboard/profile"
            className="bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
          >
            {tr.dashboard.completeProfile} →
          </Link>
        </div>
      )}

      {/* Agents grid */}
      <div className="mt-14">
        <div className="mb-6 flex items-baseline justify-between">
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            {tr.dashboard.agentsHeader(AGENTS.length)}
          </div>
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
            {tr.dashboard.pickOneToChat}
          </span>
        </div>
        <div className="grid gap-px bg-white/5 md:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((agent, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const ad = tr.agentsData[agent.slug as keyof typeof tr.agentsData] ?? agent;
            return (
              <Link
                key={agent.slug}
                href={`/dashboard/agents/${agent.slug}`}
                className="group relative block bg-ink-950/80 backdrop-blur-sm p-7 transition hover:bg-ink-900/70"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-5 top-3 select-none text-[5.5rem] font-semibold leading-none tracking-tighter text-white/[0.03] tabular-nums transition group-hover:text-accent/10"
                >
                  {num}
                </span>

                <div className="flex items-center justify-between">
                  <span className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
                    Agent · {num}
                  </span>
                  <span
                    aria-hidden
                    className="h-2 w-2 bg-white/10 transition group-hover:bg-accent"
                  />
                </div>

                <div className="relative mt-10">
                  <h2 className="text-lg font-semibold leading-tight tracking-tight text-ink-50">
                    {ad.name}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-accent">{ad.tagline}</p>
                  <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-ink-300">
                    {ad.description}
                  </p>
                </div>

                <div className="relative mt-6 flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition group-hover:text-accent">
                  {tr.dashboard.startConversation}
                  <span aria-hidden className="transition group-hover:translate-x-0.5">
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {!user.isPro && (
        <div className="mt-10 border border-accent/30 bg-accent/5 p-6">
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            {tr.dashboard.freePlanActive}
          </div>
          <h3 className="mt-2 text-lg font-semibold tracking-tight text-ink-50">
            {tr.dashboard.freePlanTitle}
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-ink-300">
            Free plan: $0.10/week budget. Pro plan: $0.73/week. Builder plan: $4.56/week.
            Budgets reset every Monday.
          </p>
          <Link
            href="/pricing"
            className="mt-5 inline-block bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
          >
            {tr.common.seeProPricing} →
          </Link>
        </div>
      )}
    </div>
  );
}

function StatCard({
  code,
  label,
  value,
  suffix,
  meta,
  href,
  barPct,
  barColor,
  footnote,
}: {
  code: string;
  label: string;
  value: string;
  suffix: string;
  meta: string;
  href?: string;
  barPct?: number;
  barColor?: string;
  footnote?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
        <span>
          {code} · {label}
        </span>
        <span className={href ? "text-ink-300 transition group-hover:text-accent" : ""}>
          {meta}
        </span>
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
          {value}
        </span>
        <span className="text-sm text-ink-400">{suffix}</span>
      </div>
      {typeof barPct === "number" && (
        <div className="mt-5 h-[3px] w-full overflow-hidden bg-white/5">
          <div
            className={`h-full transition-all ${barColor ?? "bg-accent"}`}
            style={{ width: `${barPct}%` }}
          />
        </div>
      )}
      {footnote && <p className="mt-5 text-xs text-ink-400">{footnote}</p>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="group block bg-ink-950/80 backdrop-blur-sm p-6 transition hover:bg-ink-900/70">
        {body}
      </Link>
    );
  }
  return <div className="bg-ink-950/80 backdrop-blur-sm p-6">{body}</div>;
}
