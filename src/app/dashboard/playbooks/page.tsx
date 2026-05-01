import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PLAYBOOKS } from "@/lib/playbooks";
import { getAgentBySlug } from "@/lib/agents";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function PlaybooksPage() {
  await requireUser();
  const locale = await getLocale();
  const tr = t(locale);

  const audiences = Array.from(new Set(PLAYBOOKS.map((p) => p.audience)));

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <div className="flex flex-col gap-3">
        <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
          <span className="h-1.5 w-1.5 bg-accent" />
          {tr.playbooks.kicker(PLAYBOOKS.length)}
        </div>
        <h1 className="text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
          {tr.playbooks.headline}
        </h1>
        <p className="max-w-2xl text-ink-300">{tr.playbooks.intro}</p>
      </div>

      <div className="mt-12 flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
        <span aria-hidden className="h-px w-8 bg-white/10" />
        {tr.playbooks.filterAudience}
        <div className="flex flex-wrap gap-1.5">
          {audiences.map((a) => (
            <span
              key={a}
              className="border border-white/10 bg-white/[0.02] px-2.5 py-1 text-[0.65rem] tracking-[0.14em] text-ink-300"
            >
              {a}
            </span>
          ))}
        </div>
        <span aria-hidden className="h-px flex-1 bg-white/10" />
      </div>

      <div className="mt-8 grid gap-px bg-white/5 md:grid-cols-2">
        {PLAYBOOKS.map((p) => {
          const agent = getAgentBySlug(p.agentSlug);
          const firstStep = p.steps[0]?.prompt ?? "";
          const href = `/dashboard/agents/${p.agentSlug}?playbook=${p.slug}&step=1&starter=${encodeURIComponent(firstStep)}`;
          const translated = tr.playbooks.data.find((d) => d.slug === p.slug);
          const title = translated?.title ?? p.title;
          const outcome = translated?.outcome ?? p.outcome;
          const audienceLabel =
            tr.playbooks.audienceLabels[p.audience as keyof typeof tr.playbooks.audienceLabels] ??
            p.audience;
          return (
            <Link
              key={p.slug}
              href={href}
              className="group relative flex flex-col bg-ink-950 p-7 transition hover:bg-ink-900/70"
            >
              <div className="flex items-center justify-between text-[0.7rem] font-medium uppercase tracking-[0.22em]">
                <span className="text-ink-500 tabular-nums">{p.code}</span>
                <span className="flex items-center gap-1.5 text-accent">
                  <span aria-hidden className="h-1.5 w-1.5 bg-accent" />
                  {audienceLabel}
                </span>
              </div>

              <h2 className="mt-6 text-xl font-semibold leading-tight tracking-tight text-ink-50">
                {title}
              </h2>
              <p className="mt-2 max-w-[50ch] text-sm leading-relaxed text-ink-300">
                {outcome}
              </p>

              <div className="mt-5 flex items-center gap-4 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink-500">
                <span>{tr.playbooks.steps(p.steps.length, p.estMinutes)}</span>
                <span aria-hidden className="h-px flex-1 bg-white/10" />
                <span>{agent?.name.split(" ")[0] ?? tr.agents.agentLabel}</span>
              </div>

              <div className="mt-6 flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink-400 transition group-hover:text-accent">
                {tr.playbooks.runPlaybook}
                <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
        <span aria-hidden className="h-px flex-1 bg-white/10" />
        {tr.playbooks.missingPlaybook}{" "}
        <a href="mailto:hello@eleviq.com" className="text-accent hover:underline">
          {tr.playbooks.requestOne}
        </a>
        <span aria-hidden className="h-px flex-1 bg-white/10" />
      </div>
    </div>
  );
}
