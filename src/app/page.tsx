import Link from "next/link";
import { NavBar } from "@/components/NavBar";
import { AGENTS } from "@/lib/agents";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function HomePage() {
  const locale = await getLocale();
  const tr = t(locale);
  const h = tr.home;

  return (
    <>
      <NavBar />

      <main className="relative">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-white/5 px-6 pt-20 pb-24 md:pt-28 md:pb-32">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-16 hidden md:block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="" className="h-[560px] w-auto opacity-[0.06]" />
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"
          />

          <div className="relative mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-center">
            <div>
              <SpecRow left="v1 · EINDHOVEN NL" right="STATUS — LIVE" accent />

              <h1 className="mt-8 text-balance text-[clamp(2.5rem,6.5vw,4.75rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink-50">
                {h.heroLine1}
                <br />
                {h.heroLine2}{" "}
                <span className="text-accent">{h.heroHighlight1}</span>
                <br />
                <span className="text-accent">{h.heroHighlight2}</span>
              </h1>

              <p className="mt-8 max-w-[52ch] text-[1.0625rem] leading-relaxed text-ink-200">
                {h.heroBody}
              </p>

              <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/signup"
                  className="group inline-flex items-center justify-center gap-2 bg-accent px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] text-ink-950 transition hover:bg-accent-soft"
                >
                  {h.startFree}
                  <span aria-hidden className="transition group-hover:translate-x-0.5">
                    →
                  </span>
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 border border-white/15 px-6 py-3.5 text-sm font-medium uppercase tracking-[0.08em] text-ink-100 transition hover:border-accent/60 hover:text-accent"
                >
                  {h.seePricing}
                </Link>
              </div>
              <p className="mt-4 text-xs text-ink-400">{h.noCreditCard}</p>
            </div>

            {/* Right column — compact stat card */}
            <div className="relative hidden md:block">
              <div className="relative ml-auto max-w-sm border border-white/10 bg-ink-900/60 p-7 backdrop-blur-sm">
                <CornerMarker />
                <div className="flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400">
                  <span className="h-1.5 w-1.5 bg-accent" />
                  {h.systemCard}
                </div>
                <ul className="mt-6 space-y-4 text-sm text-ink-200">
                  <FeatureLine label={h.systemLabels.agents} value={h.systemValues.agents} />
                  <FeatureLine label={h.systemLabels.memory} value={h.systemValues.memory} />
                  <FeatureLine label={h.systemLabels.context} value={h.systemValues.context} />
                  <FeatureLine label={h.systemLabels.setup} value={h.systemValues.setup} />
                </ul>
                <div className="mt-7 border-t border-white/5 pt-5 text-xs leading-relaxed text-ink-400">
                  {h.systemDesc}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Agents grid */}
        <section className="border-b border-white/5 px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <SectionHeader eyebrow={h.s01eyebrow} title={h.s01title}>
              {h.s01body}
            </SectionHeader>

            <div className="mt-14 grid gap-px bg-white/5 md:grid-cols-3">
              {AGENTS.map((agent, idx) => {
                const ad = tr.agentsData[agent.slug as keyof typeof tr.agentsData] ?? agent;
                return (
                  <AgentCard
                    key={agent.slug}
                    agent={{ ...agent, ...ad }}
                    index={idx + 1}
                    openLabel={h.openAgent}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Differentiator — compounding memory */}
        <section className="border-b border-white/5 px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-14 md:grid-cols-[0.9fr_1.1fr] md:gap-20">
              <div>
                <SectionEyebrow>{h.s02eyebrow}</SectionEyebrow>
                <h2 className="mt-3 text-balance text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
                  {h.s02title}
                </h2>
                <p className="mt-6 max-w-[48ch] text-base leading-relaxed text-ink-200">
                  {h.s02body1}{" "}
                  <span className="font-medium text-ink-50">{h.s02decision}</span>{" "}
                  {h.s02body1end}
                </p>
                <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-ink-300">
                  {h.s02body2}
                </p>
              </div>

              <div className="grid gap-px bg-white/5">
                {h.pillars.map((p) => (
                  <Pillar key={p.index} index={p.index} title={p.title} desc={p.desc} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-b border-white/5 px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <SectionHeader eyebrow={h.s03eyebrow} title={h.s03title} />

            <div className="mt-14 grid gap-px bg-white/5 md:grid-cols-3">
              {h.steps.map((s) => (
                <div
                  key={s.n}
                  className="group relative bg-ink-950 p-8 transition hover:bg-ink-900/80"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-[2.75rem] font-semibold leading-none tracking-tight text-accent tabular-nums">
                      {s.n}
                    </span>
                    <span
                      aria-hidden
                      className="h-2 w-2 bg-white/10 transition group-hover:bg-accent"
                    />
                  </div>
                  <div className="mt-8 text-lg font-semibold leading-tight tracking-tight text-ink-50">
                    {s.t}
                  </div>
                  <div className="mt-2 max-w-[34ch] text-sm leading-relaxed text-ink-300">
                    {s.d}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden px-6 py-28">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-40 top-1/2 -translate-y-1/2"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="" className="h-[520px] w-auto opacity-[0.05]" />
          </div>

          <div className="relative mx-auto max-w-3xl border border-white/10 bg-ink-900/40 p-10 md:p-14">
            <CornerMarker />
            <SectionEyebrow>{h.s04eyebrow}</SectionEyebrow>
            <h2 className="mt-3 text-balance text-[clamp(1.875rem,3.6vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink-50">
              {h.s04title}
            </h2>
            <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-ink-200">
              {h.s04body}
            </p>
            <Link
              href="/signup"
              className="mt-9 inline-flex items-center gap-2 bg-accent px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] text-ink-950 transition hover:bg-accent-soft"
            >
              {h.s04cta}
              <span aria-hidden>→</span>
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="px-6 py-12">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3 text-ink-400">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-mark.png" alt="ELEVIQ" className="h-6 w-auto" />
              <span className="text-xs font-medium uppercase tracking-[0.2em]">
                {h.footerTagline}
              </span>
            </div>
            <div className="text-xs text-ink-500">
              © {new Date().getFullYear()} · {h.footerRights}
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}

function SpecRow({
  left,
  right,
  accent = false,
}: {
  left: string;
  right: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400">
      <span className="flex items-center gap-2">
        {accent ? <span className="h-1.5 w-1.5 bg-accent" /> : null}
        {left}
      </span>
      <span aria-hidden className="h-px flex-1 bg-white/10" />
      <span>{right}</span>
    </div>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
      <span className="h-1.5 w-1.5 bg-accent" />
      {children}
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid gap-10 md:grid-cols-[1fr_0.8fr] md:items-end md:gap-16">
      <div>
        <SectionEyebrow>{eyebrow}</SectionEyebrow>
        <h2 className="mt-3 text-balance text-[clamp(2rem,4vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
          {title}
        </h2>
      </div>
      {children ? (
        <p className="max-w-[48ch] text-base leading-relaxed text-ink-300 md:pb-2">{children}</p>
      ) : null}
    </div>
  );
}

function CornerMarker() {
  return (
    <>
      <span
        aria-hidden
        className="absolute left-0 top-0 h-3 w-3 border-l border-t border-accent/60"
      />
      <span
        aria-hidden
        className="absolute right-0 top-0 h-3 w-3 border-r border-t border-accent/60"
      />
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-accent/60"
      />
      <span
        aria-hidden
        className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-accent/60"
      />
    </>
  );
}

function FeatureLine({ label, value }: { label: string; value: string }) {
  return (
    <li className="flex items-baseline gap-3">
      <span className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
        {label}
      </span>
      <span aria-hidden className="h-px flex-1 translate-y-[-2px] bg-white/10" />
      <span className="font-medium text-ink-50">{value}</span>
    </li>
  );
}

function AgentCard({
  agent,
  index,
  openLabel,
}: {
  agent: { slug: string; name: string; tagline: string; description: string };
  index: number;
  openLabel: string;
}) {
  const num = String(index).padStart(2, "0");
  return (
    <Link
      href={`/dashboard/agents/${agent.slug}`}
      className="group relative block bg-ink-950 p-8 transition hover:bg-ink-900/70"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute right-6 top-4 select-none text-[7rem] font-semibold leading-none tracking-tighter text-white/[0.03] tabular-nums transition group-hover:text-accent/10"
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

      <div className="relative mt-12">
        <h3 className="text-xl font-semibold leading-tight tracking-tight text-ink-50">
          {agent.name}
        </h3>
        <p className="mt-1.5 text-sm font-medium text-accent">{agent.tagline}</p>
        <p className="mt-5 max-w-[38ch] text-sm leading-relaxed text-ink-300">
          {agent.description}
        </p>
      </div>

      <div className="relative mt-8 flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition group-hover:text-accent">
        {openLabel}
        <span aria-hidden className="transition group-hover:translate-x-0.5">
          →
        </span>
      </div>
    </Link>
  );
}

function Pillar({ index, title, desc }: { index: string; title: string; desc: string }) {
  return (
    <div className="group bg-ink-950 p-6 transition hover:bg-ink-900/70">
      <div className="flex items-center gap-3">
        <span className="flex h-6 w-6 items-center justify-center border border-accent/40 text-[0.7rem] font-semibold text-accent transition group-hover:border-accent group-hover:bg-accent group-hover:text-ink-950">
          {index}
        </span>
        <span className="text-sm font-semibold tracking-tight text-ink-50">{title}</span>
      </div>
      <p className="mt-3 max-w-[52ch] pl-9 text-sm leading-relaxed text-ink-300">{desc}</p>
    </div>
  );
}
