import Link from "next/link";
import { NavBar } from "@/components/NavBar";
import { LogoMark } from "@/components/Logo";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function PricingPage() {
  const locale = await getLocale();
  const tr = t(locale);
  const p = tr.pricing;

  const PLANS = [
    {
      key: "free" as const,
      code: "F-00",
      price: "€0",
      cadence: p.forever,
      name: p.free.name,
      blurb: p.free.blurb,
      features: p.free.features,
      cta: { label: p.free.cta, href: "/signup" },
      featured: false,
      theme: "default" as const,
    },
    {
      key: "pro" as const,
      code: "P-01",
      price: "€24",
      cadence: p.perMonth,
      name: p.pro.name,
      blurb: p.pro.blurb,
      features: p.pro.features,
      cta: { label: p.pro.cta, href: "/signup" },
      featured: true,
      theme: "pro" as const,
    },
    {
      key: "builder" as const,
      code: "B-02",
      price: "€69",
      cadence: p.perMonth,
      name: p.builder.name,
      blurb: p.builder.blurb,
      features: p.builder.features,
      cta: { label: p.builder.cta, href: "/signup" },
      featured: false,
      theme: "builder" as const,
    },
  ];

  return (
    <>
      <NavBar />
      <main className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 top-0 text-accent/[0.04]"
        >
          <LogoMark className="h-[520px] w-[624px]" />
        </div>

        <section className="relative px-6 py-20">
          <div className="mx-auto max-w-5xl">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
                <span className="h-1.5 w-1.5 bg-accent" />
                {p.kicker}
              </div>
              <h1 className="mt-3 text-balance text-[clamp(2.25rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
                {p.headline}
              </h1>
              <p className="mt-5 max-w-xl text-ink-200">{p.intro}</p>
            </div>

            <div className="mt-14 grid gap-px bg-white/5 md:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.key}
                  className={`relative p-8 md:p-10 transition-[box-shadow,border-color] ${
                    plan.theme === "default"
                      ? "border border-white/[0.06] bg-ink-950"
                      : plan.theme === "pro"
                      ? "border border-pro/40 bg-[linear-gradient(180deg,rgba(61,184,191,0.12)_0%,rgba(17,17,20,0.98)_38%,#0A0A0B_100%)] shadow-[0_0_0_1px_rgba(61,184,191,0.12),0_20px_56px_-28px_rgba(61,184,191,0.35)]"
                      : "border border-accent/40 bg-[linear-gradient(180deg,rgba(232,163,61,0.14)_0%,rgba(17,17,20,0.98)_38%,#0A0A0B_100%)] shadow-[0_0_0_1px_rgba(232,163,61,0.14),0_20px_56px_-28px_rgba(232,163,61,0.33)]"
                  }`}
                >
                  {(plan.featured || plan.theme === "builder") && (
                    <CornerMarker tone={plan.theme === "builder" ? "builder" : "pro"} />
                  )}

                  <div className="flex items-center justify-between text-[0.7rem] font-medium uppercase tracking-[0.22em]">
                    <span
                      className={
                        plan.theme === "pro"
                          ? "text-pro"
                          : plan.theme === "builder"
                          ? "text-accent"
                          : "text-ink-400"
                      }
                    >
                      {plan.code} — {plan.name}
                    </span>
                    {plan.featured && (
                      <span className="flex items-center gap-1.5 text-pro">
                        <span className="h-1.5 w-1.5 bg-pro" />
                        {p.recommended}
                      </span>
                    )}
                  </div>

                  <div className="mt-8 flex items-baseline gap-2">
                    <span
                      className={`text-5xl font-semibold tracking-[-0.03em] tabular-nums ${
                        plan.theme === "default" ? "text-ink-200" : "text-ink-50"
                      }`}
                    >
                      {plan.price}
                    </span>
                    <span
                      className={`text-sm ${plan.theme === "default" ? "text-ink-500" : "text-ink-400"}`}
                    >
                      {plan.cadence}
                    </span>
                  </div>
                  <p
                    className={`mt-3 text-sm ${
                      plan.theme === "default" ? "text-ink-500" : "text-ink-300"
                    }`}
                  >
                    {plan.blurb}
                  </p>

                  <div
                    className={`mt-8 h-px ${
                      plan.theme === "default"
                        ? "bg-white/[0.07]"
                        : plan.theme === "pro"
                        ? "bg-gradient-to-r from-transparent via-pro/45 to-transparent"
                        : "bg-gradient-to-r from-transparent via-accent/35 to-transparent"
                    }`}
                  />

                  <ul className="mt-6 space-y-3 text-sm">
                    {plan.features.map((f) => (
                      <li
                        key={f}
                        className={`flex items-start gap-3 ${
                          plan.theme === "default" ? "text-ink-500" : "text-ink-200"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`mt-[0.45rem] h-1.5 w-1.5 flex-shrink-0 ${
                            plan.theme === "pro"
                              ? "bg-pro"
                              : plan.theme === "builder"
                              ? "bg-accent"
                              : "bg-ink-600"
                          }`}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={plan.cta.href}
                    className={`mt-10 block py-3 text-center text-sm font-semibold uppercase tracking-[0.1em] transition ${
                      plan.theme === "pro"
                        ? "bg-pro text-pro-ink hover:bg-pro-soft"
                        : plan.theme === "builder"
                          ? "border border-accent/40 text-accent hover:border-accent hover:text-amber-200"
                          : "border border-white/[0.09] bg-transparent text-ink-300 hover:border-white/25 hover:text-ink-100"
                    }`}
                  >
                    {plan.cta.label} →
                  </Link>
                </div>
              ))}
            </div>

            <div className="mt-12 flex items-center gap-4 text-xs text-ink-400">
              <span aria-hidden className="h-px flex-1 bg-white/10" />
              <span className="uppercase tracking-[0.18em]">
                {p.questions}{" "}
                <a href="mailto:hello@eleviq.com" className="text-accent hover:underline">
                  hello@eleviq.com
                </a>
              </span>
              <span aria-hidden className="h-px flex-1 bg-white/10" />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function CornerMarker({ tone = "pro" }: { tone?: "pro" | "builder" }) {
  const color =
    tone === "builder" ? "border-accent/60" : "border-pro/70";
  return (
    <>
      <span aria-hidden className={`absolute left-0 top-0 h-3 w-3 border-l border-t ${color}`} />
      <span aria-hidden className={`absolute right-0 top-0 h-3 w-3 border-r border-t ${color}`} />
      <span aria-hidden className={`absolute bottom-0 left-0 h-3 w-3 border-b border-l ${color}`} />
      <span aria-hidden className={`absolute bottom-0 right-0 h-3 w-3 border-b border-r ${color}`} />
    </>
  );
}
