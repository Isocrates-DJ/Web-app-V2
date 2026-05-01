"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Logo, LogoMark } from "@/components/Logo";
import { AGENTS } from "@/lib/agents";
import { useLocale } from "@/components/LocaleProvider";
import type { Dict } from "@/lib/i18n";

type ProfileStep = {
  oneLiner: string;
  whatYouSell: string;
  idealClient: string;
  topChallenges: string;
};

type Props = {
  firstName: string | null;
  initial: ProfileStep;
};

export function OnboardingFlow({ firstName, initial }: Props) {
  const router = useRouter();
  const { tr } = useLocale();
  const o = tr.onboarding;

  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<ProfileStep>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recommendedAgent = useMemo(() => recommendAgent(profile, o.reasons), [profile, o.reasons]);

  const STEPS = [
    { n: 1, title: o.stepTitles[0] },
    { n: 2, title: o.stepTitles[1] },
    { n: 3, title: o.stepTitles[2] },
  ];

  async function saveProfile(next: number) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setBusy(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({ error: o.errorGeneric }));
      setError(d.error ?? o.errorGeneric);
      return;
    }
    setStep(next);
  }

  async function finish(agentSlug: string, starter?: string) {
    setBusy(true);
    await fetch("/api/onboarding/complete", { method: "POST" });
    const url = new URL(`/dashboard/agents/${agentSlug}`, window.location.origin);
    if (starter) url.searchParams.set("starter", starter);
    router.push(url.pathname + url.search);
    router.refresh();
  }

  async function skip() {
    await fetch("/api/onboarding/complete", { method: "POST" });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 top-20 text-accent/[0.04]"
      >
        <LogoMark className="h-[560px] w-[672px]" />
      </div>

      <header className="relative border-b border-white/5 px-6 py-5">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Logo />
          <button
            onClick={skip}
            className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition hover:text-accent"
          >
            {o.skipForNow}
          </button>
        </div>
      </header>

      <main className="relative mx-auto max-w-3xl px-6 py-10 md:py-16">
        {/* Progress */}
        <ol className="mb-14 flex items-center justify-center gap-3 text-xs">
          {STEPS.map((s, i) => {
            const active = s.n === step;
            const done = s.n < step;
            return (
              <li key={s.n} className="flex items-center gap-3">
                <div
                  className={`flex h-7 w-7 items-center justify-center border text-[0.7rem] font-semibold tabular-nums transition ${
                    active
                      ? "border-accent bg-accent text-ink-950"
                      : done
                        ? "border-accent/60 bg-accent/15 text-accent"
                        : "border-white/15 text-ink-500"
                  }`}
                >
                  {done ? "✓" : String(s.n).padStart(2, "0")}
                </div>
                <span
                  className={`hidden text-[0.7rem] font-medium uppercase tracking-[0.18em] md:inline ${
                    active ? "text-ink-50" : done ? "text-accent" : "text-ink-500"
                  }`}
                >
                  {s.title}
                </span>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-px w-6 transition md:w-10 ${done ? "bg-accent" : "bg-white/10"}`}
                  />
                )}
              </li>
            );
          })}
        </ol>

        {step === 1 && (
          <StepOne
            firstName={firstName}
            profile={profile}
            setProfile={setProfile}
            busy={busy}
            error={error}
            onContinue={() => saveProfile(2)}
            o={o}
          />
        )}

        {step === 2 && (
          <StepTwo
            recommendedSlug={recommendedAgent.slug}
            recommendedReason={recommendedAgent.reason}
            onBack={() => setStep(1)}
            onContinue={() => setStep(3)}
            o={o}
          />
        )}

        {step === 3 && (
          <StepThree
            recommendedSlug={recommendedAgent.slug}
            recommendedReason={recommendedAgent.reason}
            busy={busy}
            onBack={() => setStep(2)}
            onFinish={finish}
            o={o}
          />
        )}

        <div className="mt-12 flex items-center gap-3 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink-500">
          <span aria-hidden className="h-px flex-1 bg-white/10" />
          {o.privacy}
          <span aria-hidden className="h-px flex-1 bg-white/10" />
        </div>
      </main>
    </div>
  );
}

type OnboardingDict = Dict["onboarding"];

function StepEyebrow({ n, total, label }: { n: number; total: number; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
      <span className="h-1.5 w-1.5 bg-accent" />
      {String(n).padStart(2, "0")} / {String(total).padStart(2, "0")} · {label}
    </div>
  );
}

function StepOne({
  firstName,
  profile,
  setProfile,
  busy,
  error,
  onContinue,
  o,
}: {
  firstName: string | null;
  profile: ProfileStep;
  setProfile: (p: ProfileStep) => void;
  busy: boolean;
  error: string | null;
  onContinue: () => void;
  o: OnboardingDict;
}) {
  const canContinue = profile.oneLiner.trim().length > 0 || profile.whatYouSell.trim().length > 0;

  return (
    <div className="animate-fade-in">
      <StepEyebrow n={1} total={3} label={o.s1label} />
      <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
        {firstName ? o.welcome(firstName) : o.welcomeAnon}
      </h1>
      <p className="mt-4 max-w-2xl text-ink-300">{o.s1body}</p>

      <div className="mt-8 space-y-6">
        <Field label={o.f1label} hint={o.f1hint}>
          <input
            value={profile.oneLiner}
            onChange={(e) => setProfile({ ...profile, oneLiner: e.target.value })}
            className={inputCls}
            placeholder={o.f1placeholder}
          />
        </Field>

        <Field label={o.f2label} hint={o.f2hint}>
          <textarea
            rows={3}
            value={profile.whatYouSell}
            onChange={(e) => setProfile({ ...profile, whatYouSell: e.target.value })}
            className={inputCls}
            placeholder={o.f2placeholder}
          />
        </Field>

        <Field label={o.f3label} hint={o.f3hint}>
          <textarea
            rows={2}
            value={profile.idealClient}
            onChange={(e) => setProfile({ ...profile, idealClient: e.target.value })}
            className={inputCls}
            placeholder={o.f3placeholder}
          />
        </Field>

        <Field label={o.f4label} hint={o.f4hint}>
          <textarea
            rows={2}
            value={profile.topChallenges}
            onChange={(e) => setProfile({ ...profile, topChallenges: e.target.value })}
            className={inputCls}
            placeholder={o.f4placeholder}
          />
        </Field>
      </div>

      {error && (
        <div className="mt-4 border border-state-error/30 bg-state-error/10 px-3 py-2 text-sm text-state-error-fg">
          {error}
        </div>
      )}

      <div className="mt-10 flex items-center justify-end">
        <button
          onClick={onContinue}
          disabled={busy || !canContinue}
          className="bg-accent px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? o.saving : o.continue}
        </button>
      </div>
    </div>
  );
}

function StepTwo({
  recommendedSlug,
  recommendedReason,
  onBack,
  onContinue,
  o,
}: {
  recommendedSlug: string;
  recommendedReason: string;
  onBack: () => void;
  onContinue: () => void;
  o: OnboardingDict;
}) {
  const { tr } = useLocale();
  return (
    <div className="animate-fade-in">
      <StepEyebrow n={2} total={3} label={o.s2label} />
      <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
        {o.s2headline}
      </h1>
      <p className="mt-4 max-w-2xl text-ink-300">{o.s2body}</p>

      <div className="mt-10 grid gap-px bg-white/5">
        {AGENTS.map((a, idx) => {
          const isRecommended = a.slug === recommendedSlug;
          const num = String(idx + 1).padStart(2, "0");
          const ad = tr.agentsData[a.slug as keyof typeof tr.agentsData] ?? a;
          return (
            <div
              key={a.slug}
              className={`relative p-6 ${isRecommended ? "bg-ink-900/70" : "bg-ink-950"}`}
            >
              {isRecommended && (
                <>
                  <span aria-hidden className="absolute left-0 top-0 h-3 w-3 border-l border-t border-accent/60" />
                  <span aria-hidden className="absolute right-0 top-0 h-3 w-3 border-r border-t border-accent/60" />
                  <span aria-hidden className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-accent/60" />
                  <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-accent/60" />
                </>
              )}
              <div className="flex items-center justify-between">
                <span className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
                  Agent · {num}
                </span>
                {isRecommended && (
                  <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-accent">
                    <span className="h-1.5 w-1.5 bg-accent" />
                    {o.recommendedForYou}
                  </span>
                )}
              </div>
              <h3 className="mt-5 text-lg font-semibold tracking-tight text-ink-50">{ad.name}</h3>
              <p className="mt-1 text-sm font-medium text-accent">{ad.tagline}</p>
              <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-ink-300">
                {ad.description}
              </p>
              {isRecommended && (
                <p className="mt-4 border-t border-white/10 pt-3 text-xs italic text-ink-400">
                  {o.why} {recommendedReason}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition hover:text-ink-100"
        >
          {o.back}
        </button>
        <button
          onClick={onContinue}
          className="bg-accent px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
        >
          {o.continue}
        </button>
      </div>
    </div>
  );
}

function StepThree({
  recommendedSlug,
  recommendedReason,
  busy,
  onBack,
  onFinish,
  o,
}: {
  recommendedSlug: string;
  recommendedReason: string;
  busy: boolean;
  onBack: () => void;
  onFinish: (slug: string, starter?: string) => void;
  o: OnboardingDict;
}) {
  const { tr } = useLocale();
  const recommended = AGENTS.find((a) => a.slug === recommendedSlug)!;
  const ad = tr.agentsData[recommended.slug as keyof typeof tr.agentsData] ?? recommended;
  const [starter, setStarter] = useState(recommended.exampleStarters[0]);

  return (
    <div className="animate-fade-in">
      <StepEyebrow n={3} total={3} label={o.s3label} />
      <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
        {o.s3headline}
      </h1>
      <p className="mt-4 max-w-2xl text-ink-300">
        {o.s3body(ad.name, recommendedReason)}
      </p>

      <div className="relative mt-10 border border-accent/30 bg-ink-900/50 p-6">
        <span aria-hidden className="absolute left-0 top-0 h-3 w-3 border-l border-t border-accent/60" />
        <span aria-hidden className="absolute right-0 top-0 h-3 w-3 border-r border-t border-accent/60" />
        <span aria-hidden className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-accent/60" />
        <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-accent/60" />
        <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
          <span className="h-1.5 w-1.5 bg-accent" />
          {ad.name}
        </div>
        <div className="mt-1 text-sm text-ink-300">{ad.tagline}</div>

        <textarea
          rows={4}
          value={starter}
          onChange={(e) => setStarter(e.target.value)}
          className="mt-6 w-full border border-white/10 bg-ink-950 px-4 py-3 text-ink-50 outline-none transition focus:border-accent/60 focus:ring-1 focus:ring-accent/30"
        />

        <div className="mt-4">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
            {o.orTryOne}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {recommended.exampleStarters.map((s) => (
              <button
                key={s}
                onClick={() => setStarter(s)}
                className="border border-white/10 bg-white/[0.02] px-3 py-1.5 text-xs text-ink-200 transition hover:border-accent/60 hover:text-ink-50"
              >
                {s.length > 50 ? s.slice(0, 50) + "…" : s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition hover:text-ink-100"
        >
          {o.back}
        </button>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400 transition hover:text-ink-100"
          >
            {o.justDashboard}
          </Link>
          <button
            onClick={() => onFinish(recommended.slug, starter.trim() || undefined)}
            disabled={busy}
            className="bg-accent px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:opacity-50"
          >
            {busy ? o.starting : o.startFirstChat}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- recommendation logic -------------------------------------------------

function recommendAgent(
  profile: ProfileStep,
  reasons: Dict["onboarding"]["reasons"],
): { slug: string; reason: string } {
  const text =
    `${profile.topChallenges} ${profile.whatYouSell} ${profile.idealClient}`.toLowerCase();

  const offerKeywords =
    /(offer|package|pricing|price|productiz|retainer|bundle|tier|proposal|fuzzy|unclear)/;
  const marketingKeywords =
    /(content|post|linkedin|newsletter|inbound|lead|audience|visibility|authority|engagement|reach)/;
  const strategyKeywords =
    /(niche|position|growth|scale|hir|margin|decision|direction|strategy|compet)/;

  if (offerKeywords.test(text)) {
    return { slug: "offer-architect", reason: reasons.offer };
  }
  if (marketingKeywords.test(text)) {
    return { slug: "marketing-content", reason: reasons.marketing };
  }
  if (strategyKeywords.test(text)) {
    return { slug: "business-strategy", reason: reasons.strategy };
  }
  return { slug: "business-strategy", reason: reasons.default };
}

// --- bits -----------------------------------------------------------------

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300">
        {label}
      </span>
      {hint && <span className="mb-2 mt-1 block text-xs text-ink-500">{hint}</span>}
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

const inputCls =
  "w-full border border-white/10 bg-ink-900 px-3.5 py-2.5 text-ink-50 outline-none transition focus:border-accent/60 focus:ring-1 focus:ring-accent/30";
