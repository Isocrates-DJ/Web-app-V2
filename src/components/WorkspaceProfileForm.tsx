"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";

type WorkspaceProfile = {
  name: string;
  description: string;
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

const PROFILE_KEYS: Array<keyof Omit<WorkspaceProfile, "name" | "description">> = [
  "businessName",
  "oneLiner",
  "whatYouSell",
  "idealClient",
  "stage",
  "monthlyRevenue",
  "positioning",
  "topChallenges",
  "goals90Days",
  "additionalContext",
];

function calcCompleteness(data: WorkspaceProfile): number {
  const filled = PROFILE_KEYS.filter((k) => data[k].trim().length > 0).length;
  return Math.round((filled / PROFILE_KEYS.length) * 100);
}

export function WorkspaceProfileForm({
  workspaceId,
  initial,
}: {
  workspaceId: string;
  initial: WorkspaceProfile;
}) {
  const router = useRouter();
  const { tr } = useLocale();
  const p = tr.profile;

  const [data, setData] = useState<WorkspaceProfile>(initial);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  function update<K extends keyof WorkspaceProfile>(key: K, value: WorkspaceProfile[K]) {
    setData((d) => ({ ...d, [key]: value }));
    setSavedAt(null);
  }

  async function onReset() {
    setResetting(true);
    setError(null);
    const nullFields = {
      businessName: null,
      oneLiner: null,
      whatYouSell: null,
      idealClient: null,
      stage: null,
      monthlyRevenue: null,
      positioning: null,
      topChallenges: null,
      goals90Days: null,
      additionalContext: null,
    };
    const res = await fetch(`/api/workspaces/${workspaceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nullFields),
    });
    setResetting(false);
    setConfirmReset(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({ error: p.errorGeneric }));
      setError(d.error ?? p.errorGeneric);
      return;
    }
    setData((d) => ({ ...d, ...Object.fromEntries(PROFILE_KEYS.map((k) => [k, ""])) }));
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(data)) {
      payload[k] = (v as string).trim() || null;
    }
    // name is required, restore if emptied
    payload.name = data.name.trim() || initial.name;

    const res = await fetch(`/api/workspaces/${workspaceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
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

  const completeness = calcCompleteness(data);

  return (
    <form onSubmit={onSubmit} className="mt-10 space-y-6">
      {/* Completeness bar */}
      <div className="flex items-center gap-3 border border-white/5 bg-white/[0.02] px-4 py-3">
        <div className="flex-1 overflow-hidden rounded-full bg-white/10 h-1">
          <div
            className={`h-full transition-all duration-500 ${
              completeness >= 80 ? "bg-accent" : completeness >= 40 ? "bg-accent" : "bg-ink-500"
            }`}
            style={{ width: `${completeness}%` }}
          />
        </div>
        <span className="text-[0.65rem] font-medium tabular-nums uppercase tracking-[0.15em] text-ink-400">
          {completeness}% complete
        </span>
      </div>

      {/* Identity */}
      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Workspace name" hint="Internal label — not shown to agents.">
          <input
            value={data.name}
            onChange={(e) => update("name", e.target.value)}
            className={inputCls}
            placeholder="Client: TechCo"
            maxLength={60}
          />
        </Field>
        <Field label="Description" hint="Optional short note for your own reference.">
          <input
            value={data.description}
            onChange={(e) => update("description", e.target.value)}
            className={inputCls}
            placeholder="E-commerce rebranding project"
            maxLength={200}
          />
        </Field>
      </div>

      <div className="border-t border-white/5 pt-6">
        <p className="text-[0.65rem] font-medium uppercase tracking-[0.22em] text-ink-500">
          Business context — agents use this when workspace is active
        </p>
      </div>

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

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-6">
        <div className="text-sm">
          {error && <span className="text-state-error-fg">{error}</span>}
          {!error && savedAt && (
            <span className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-accent">
              <span className="h-1.5 w-1.5 bg-accent" />
              {p.savedAt(savedAt.toLocaleTimeString())}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {confirmReset ? (
            <span className="flex items-center gap-2">
              <span className="text-xs text-ink-300">Clear all business context?</span>
              <button
                type="button"
                onClick={onReset}
                disabled={resetting}
                className="border border-state-error/40 px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-state-error-fg transition hover:border-state-error/40 hover:text-state-error-fg disabled:opacity-50"
              >
                {resetting ? "Resetting…" : "Confirm reset"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-500 transition hover:text-ink-300"
              >
                Cancel
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-500 transition hover:text-state-error-fg"
            >
              Reset profile data
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="bg-accent px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:opacity-60"
          >
            {saving ? p.saving : p.save}
          </button>
        </div>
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
