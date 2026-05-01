"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";

type Profile = {
  businessName: string;
  oneLiner: string;
  whatYouSell: string;
  idealClient: string;
  stage: string;
  monthlyRevenue: string;
  positioning: string;
  topChallenges: string;
  goals90Days: string;
  additionalContext: string;
};

export function ProfileForm({ initial }: { initial: Profile }) {
  const router = useRouter();
  const { tr } = useLocale();
  const p = tr.profile;

  const [data, setData] = useState<Profile>(initial);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setData((d) => ({ ...d, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({ error: p.errorGeneric }));
      setError(d.error ?? p.errorGeneric);
      return;
    }
    setSavedAt(new Date());
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-10 space-y-6">
      <Field label={p.f_businessName_label} hint={p.f_businessName_hint}>
        <input
          value={data.businessName}
          onChange={(e) => update("businessName", e.target.value)}
          className={inputCls}
          placeholder="Acme Studio"
        />
      </Field>

      <Field label={p.f_oneLiner_label} hint={p.f_oneLiner_hint}>
        <input
          value={data.oneLiner}
          onChange={(e) => update("oneLiner", e.target.value)}
          className={inputCls}
          placeholder={p.f_oneLiner_placeholder}
        />
      </Field>

      <Field label={p.f_whatYouSell_label} hint={p.f_whatYouSell_hint}>
        <textarea
          rows={3}
          value={data.whatYouSell}
          onChange={(e) => update("whatYouSell", e.target.value)}
          className={inputCls}
          placeholder={p.f_whatYouSell_placeholder}
        />
      </Field>

      <Field label={p.f_idealClient_label} hint={p.f_idealClient_hint}>
        <textarea
          rows={3}
          value={data.idealClient}
          onChange={(e) => update("idealClient", e.target.value)}
          className={inputCls}
          placeholder={p.f_idealClient_placeholder}
        />
      </Field>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label={p.f_stage_label} hint={p.f_stage_hint}>
          <select
            value={data.stage}
            onChange={(e) => update("stage", e.target.value)}
            className={inputCls}
          >
            <option value="">{p.select}</option>
            {p.stages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <Field label={p.f_revenue_label} hint={p.f_revenue_hint}>
          <select
            value={data.monthlyRevenue}
            onChange={(e) => update("monthlyRevenue", e.target.value)}
            className={inputCls}
          >
            <option value="">{p.select}</option>
            {p.revenueBands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label={p.f_positioning_label} hint={p.f_positioning_hint}>
        <textarea
          rows={3}
          value={data.positioning}
          onChange={(e) => update("positioning", e.target.value)}
          className={inputCls}
          placeholder={p.f_positioning_placeholder}
        />
      </Field>

      <Field label={p.f_challenges_label} hint={p.f_challenges_hint}>
        <textarea
          rows={3}
          value={data.topChallenges}
          onChange={(e) => update("topChallenges", e.target.value)}
          className={inputCls}
          placeholder={p.f_challenges_placeholder}
        />
      </Field>

      <Field label={p.f_goals_label} hint={p.f_goals_hint}>
        <textarea
          rows={3}
          value={data.goals90Days}
          onChange={(e) => update("goals90Days", e.target.value)}
          className={inputCls}
          placeholder={p.f_goals_placeholder}
        />
      </Field>

      <Field label={p.f_additional_label} hint={p.f_additional_hint}>
        <textarea
          rows={3}
          value={data.additionalContext}
          onChange={(e) => update("additionalContext", e.target.value)}
          className={inputCls}
          placeholder={p.f_additional_placeholder}
        />
      </Field>

      <div className="flex items-center justify-between border-t border-white/5 pt-6">
        <div className="text-sm">
          {error && <span className="text-state-error-fg">{error}</span>}
          {!error && savedAt && (
            <span className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-accent">
              <span className="h-1.5 w-1.5 bg-accent" />
              {p.savedAt(savedAt.toLocaleTimeString())}
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:opacity-60"
        >
          {saving ? p.saving : p.save}
        </button>
      </div>
    </form>
  );
}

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
