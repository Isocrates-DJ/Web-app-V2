"use client";

import { useState, useCallback, useRef } from "react";
import { AGENTS } from "@/lib/agents";

type Step = {
  id: string;
  order: number;
  title: string;
  agentSlug: string | null;
  modelOverride: string | null;
  prompt: string | null;
  benefit: string | null;
  buildCommand: string | null;
  testCommand: string | null;
  targetPath: string | null;
  writePolicy: string | null;
  status: string;
  agentOutput: string | null;
  completedAt: string | null;
};

type Roadmap = {
  id: string;
  title: string;
  description: string | null;
  autoRun: boolean;
  steps: Step[];
};

type Props = {
  initialRoadmaps: Roadmap[];
  isPro: boolean;
};

const STATUS_COLORS: Record<string, string> = {
  done: "text-state-success-fg",
  "in-progress": "text-accent",
  pending: "text-ink-500",
};

const STATUS_LABELS: Record<string, string> = {
  done: "Done",
  "in-progress": "Running…",
  pending: "Pending",
};

function ProgressBar({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.status === "done").length;
  const pct = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0;
  return (
    <div className="mt-2 flex items-center gap-3">
      <div className="h-px flex-1 bg-white/10">
        <div
          className="h-px bg-accent transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[0.65rem] tabular-nums text-ink-500">
        {done}/{steps.length}
      </span>
    </div>
  );
}

// ─── Single step execution (returns nextStepId if server signals one) ─────────
async function executeStep(
  roadmapId: string,
  stepId: string,
  onDelta: (text: string) => void,
  onStatusChange: (stepId: string, status: string, output?: string) => void,
): Promise<{ nextStepId: string | null; usageLimitHit: boolean; errorMsg: string | null }> {
  onStatusChange(stepId, "in-progress");

  try {
    const res = await fetch(`/api/roadmap/${roadmapId}/steps/${stepId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "run" }),
    });

    if (!res.ok || !res.body) {
      const err = await res.json().catch(() => ({ error: "Failed to start" }));
      onStatusChange(stepId, "pending");
      return {
        nextStepId: null,
        usageLimitHit: !!err.usageLimitHit,
        errorMsg: err.error ?? "Step failed",
      };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulated = "";
    let nextStepId: string | null = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split("\n")) {
        if (!line.startsWith("data: ")) continue;
        try {
          const event = JSON.parse(line.slice(6));
          if (event.type === "delta") {
            accumulated += event.text;
            onDelta(accumulated);
          } else if (event.type === "done") {
            nextStepId = event.nextStepId ?? null;
            onStatusChange(stepId, "done", accumulated);
          } else if (event.type === "error") {
            onStatusChange(stepId, "pending");
          }
        } catch { /* ignore */ }
      }
    }

    return { nextStepId, usageLimitHit: false, errorMsg: null };
  } catch {
    onStatusChange(stepId, "pending");
    return { nextStepId: null, usageLimitHit: false, errorMsg: "Network error" };
  }
}

function StepRow({
  step,
  roadmapId,
  activeStepId,
  streamTextMap,
  onManualToggle,
  onRunSingle,
}: {
  step: Step;
  roadmapId: string;
  activeStepId: string | null;
  streamTextMap: Record<string, string>;
  onManualToggle: (stepId: string, currentStatus: string) => void;
  onRunSingle: (stepId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isStreaming = activeStepId === step.id;
  const streamText = streamTextMap[step.id] ?? "";
  const displayText = isStreaming ? streamText : step.agentOutput ?? "";
  const isRunnable =
    !!step.agentSlug && !!step.prompt && step.status !== "done" && !activeStepId;

  return (
    <li className="group border-b border-white/5 last:border-0">
      <div className="flex items-start gap-4 py-4">
        <div className="flex flex-col items-center gap-1.5 pt-0.5">
          <span className="text-[0.6rem] tabular-nums text-ink-600">{step.order}</span>
          <button
            onClick={() => onManualToggle(step.id, step.status)}
            title={step.status === "done" ? "Mark as pending" : "Mark as done"}
            className={[
              "h-3.5 w-3.5 rounded-full border transition",
              step.status === "done"
                ? "border-state-success bg-state-success"
                : step.status === "in-progress"
                ? "border-accent bg-accent/30"
                : "border-white/20 bg-transparent hover:border-white/40",
            ].join(" ")}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className={["text-sm font-medium", step.status === "done" ? "text-ink-300 line-through" : "text-ink-100"].join(" ")}>
              {step.title}
            </span>
            <span className={`text-[0.65rem] font-medium ${STATUS_COLORS[step.status] ?? "text-ink-500"}`}>
              {isStreaming ? "Running…" : (STATUS_LABELS[step.status] ?? step.status)}
            </span>
            {step.agentSlug && (
              <span className="text-[0.6rem] uppercase tracking-wider text-ink-600">
                {AGENTS.find((a) => a.slug === step.agentSlug)?.name ?? step.agentSlug}
              </span>
            )}
            {step.modelOverride && (
              <span className="text-[0.6rem] border border-white/10 px-1.5 py-0.5 text-ink-500">
                {step.modelOverride.includes("haiku") ? "Haiku" : step.modelOverride.includes("opus") ? "Opus" : "Sonnet"}
              </span>
            )}
          </div>

          {step.benefit && <p className="mt-0.5 text-xs text-ink-500">{step.benefit}</p>}
          {(step.targetPath || step.writePolicy || step.buildCommand || step.testCommand) && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.6rem] text-ink-500">
              {step.targetPath && <span className="border border-white/10 px-1.5 py-0.5">Path: {step.targetPath}</span>}
              {step.writePolicy && <span className="border border-white/10 px-1.5 py-0.5">Write: {step.writePolicy}</span>}
              {step.buildCommand && <span className="border border-white/10 px-1.5 py-0.5">Build: {step.buildCommand}</span>}
              {step.testCommand && <span className="border border-white/10 px-1.5 py-0.5">Test: {step.testCommand}</span>}
            </div>
          )}

          {(displayText) && (
            <div className="mt-3 border border-white/5 bg-ink-900 px-4 py-3">
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-ink-300">
                {expanded || isStreaming ? displayText : displayText.slice(0, 300) + (displayText.length > 300 ? "…" : "")}
              </p>
              {!isStreaming && displayText.length > 300 && (
                <button onClick={() => setExpanded(!expanded)} className="mt-2 text-[0.65rem] text-ink-500 hover:text-accent transition">
                  {expanded ? "Show less" : "Show full output →"}
                </button>
              )}
            </div>
          )}
        </div>

        {isRunnable && (
          <button
            onClick={() => onRunSingle(step.id)}
            className="flex-shrink-0 border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-300 transition hover:border-accent/40 hover:text-accent"
          >
            Run
          </button>
        )}
        {isStreaming && (
          <span className="flex-shrink-0 text-[0.65rem] text-accent animate-pulse">Running…</span>
        )}
      </div>
    </li>
  );
}

function RoadmapCard({
  roadmap: initial,
  isPro,
  onDelete,
}: {
  roadmap: Roadmap;
  isPro: boolean;
  onDelete: (id: string) => void;
}) {
  const [roadmap, setRoadmap] = useState(initial);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [streamTextMap, setStreamTextMap] = useState<Record<string, string>>({});
  const [runnerStatus, setRunnerStatus] = useState<"idle" | "running" | "paused" | "done">("idle");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const stopRef = useRef(false);

  const updateStep = useCallback((stepId: string, newStatus: string, output?: string) => {
    setRoadmap((prev) => ({
      ...prev,
      steps: prev.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              status: newStatus,
              agentOutput: output !== undefined ? output : s.agentOutput,
              completedAt: newStatus === "done" ? new Date().toISOString() : null,
            }
          : s,
      ),
    }));
    if (newStatus !== "in-progress") setActiveStepId(null);
  }, []);

  // ─── Full auto-run loop ──────────────────────────────────────────────────
  const runAll = useCallback(
    async (startFromStepId?: string) => {
      stopRef.current = false;
      setRunnerStatus("running");
      setStatusMsg(null);

      // Build ordered list of pending steps that have an agent + prompt
      const pending = roadmap.steps.filter(
        (s) => s.status !== "done" && s.agentSlug && s.prompt,
      );

      // Start from a specific step if requested
      const startIdx = startFromStepId
        ? pending.findIndex((s) => s.id === startFromStepId)
        : 0;
      const queue = pending.slice(startIdx < 0 ? 0 : startIdx);

      if (queue.length === 0) {
        setStatusMsg("All agent steps are already complete.");
        setRunnerStatus("done");
        return;
      }

      for (const step of queue) {
        if (stopRef.current) {
          setStatusMsg("Stopped by user.");
          setRunnerStatus("paused");
          return;
        }

        setActiveStepId(step.id);
        setStreamTextMap((prev) => ({ ...prev, [step.id]: "" }));

        const result = await executeStep(
          roadmap.id,
          step.id,
          (text) => setStreamTextMap((prev) => ({ ...prev, [step.id]: text })),
          updateStep,
        );

        if (result.usageLimitHit) {
          setStatusMsg("Message limit reached. Re-run when your quota resets.");
          setRunnerStatus("paused");
          return;
        }

        if (result.errorMsg) {
          setStatusMsg(`Stopped: ${result.errorMsg}`);
          setRunnerStatus("paused");
          return;
        }

        // Small delay between steps so the server isn't hammered
        await new Promise((r) => setTimeout(r, 1500));
      }

      setRunnerStatus("done");
      setStatusMsg("All steps complete.");
    },
    [roadmap.id, roadmap.steps, updateStep],
  );

  const stopRunner = useCallback(() => {
    stopRef.current = true;
  }, []);

  const toggleAutoRun = useCallback(async () => {
    const res = await fetch(`/api/roadmap/${roadmap.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoRun: !roadmap.autoRun }),
    });
    if (res.ok) setRoadmap((prev) => ({ ...prev, autoRun: !prev.autoRun }));
  }, [roadmap.id, roadmap.autoRun]);

  const deleteRoadmap = useCallback(async () => {
    if (!confirm(`Delete roadmap "${roadmap.title}"?`)) return;
    const res = await fetch(`/api/roadmap/${roadmap.id}`, { method: "DELETE" });
    if (res.ok) onDelete(roadmap.id);
  }, [roadmap.id, roadmap.title, onDelete]);

  const onManualToggle = useCallback(async (stepId: string, currentStatus: string) => {
    const action = currentStatus === "done" ? "pending" : "complete";
    const res = await fetch(`/api/roadmap/${roadmap.id}/steps/${stepId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) updateStep(stepId, action === "complete" ? "done" : "pending");
  }, [roadmap.id, updateStep]);

  const done = roadmap.steps.filter((s) => s.status === "done").length;
  const total = roadmap.steps.length;
  const allDone = done === total;
  const isRunning = runnerStatus === "running";

  return (
    <div className="border border-white/10 bg-ink-950">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/5">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-ink-50 truncate">{roadmap.title}</h3>
          {roadmap.description && (
            <p className="mt-1 text-xs text-ink-400">{roadmap.description}</p>
          )}
          <ProgressBar steps={roadmap.steps} />
        </div>

        <div className="flex flex-shrink-0 items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2">
            <span className="text-[0.65rem] uppercase tracking-wider text-ink-500">Auto</span>
            <button
              onClick={toggleAutoRun}
              className={["relative h-5 w-9 rounded-full transition-colors", roadmap.autoRun ? "bg-accent" : "bg-white/10"].join(" ")}
            >
              <span className={["absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform", roadmap.autoRun ? "translate-x-4" : "translate-x-0.5"].join(" ")} />
            </button>
          </label>
          <button onClick={deleteRoadmap} className="text-[0.65rem] text-ink-600 transition hover:text-state-error-fg">Delete</button>
        </div>
      </div>

      {/* Auto-run control bar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/5 bg-ink-900/40 px-6 py-3">
        <div className="flex items-center gap-3">
          {isRunning ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              <span className="text-xs text-accent">
                Running step {done + 1} of {total}…
              </span>
            </>
          ) : runnerStatus === "done" ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-state-success" />
              <span className="text-xs text-state-success-fg">{statusMsg ?? "All steps complete."}</span>
            </>
          ) : runnerStatus === "paused" ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-state-error" />
              <span className="text-xs text-state-error-fg">{statusMsg}</span>
            </>
          ) : (
            <span className="text-xs text-ink-500">
              {done}/{total} done · {total - done} remaining
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isRunning ? (
            <button
              onClick={stopRunner}
              className="border border-state-error/40 bg-bg-elevated px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-state-error-fg transition hover:bg-bg-elevated"
            >
              Stop
            </button>
          ) : (
            !allDone && (
              <button
                onClick={() => runAll()}
                className="border border-accent/40 bg-accent/10 px-4 py-1 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-accent transition hover:bg-accent/20"
              >
                Run All Automatically
              </button>
            )
          )}
        </div>
      </div>

      {allDone && (
        <div className="border-b border-white/5 bg-bg-elevated px-6 py-2">
          <span className="text-xs text-state-success-fg">All {total} steps complete.</span>
        </div>
      )}

      {/* Steps */}
      <ul className="px-6">
        {roadmap.steps.map((step) => (
          <StepRow
            key={step.id}
            step={step}
            roadmapId={roadmap.id}
            activeStepId={activeStepId}
            streamTextMap={streamTextMap}
            onManualToggle={onManualToggle}
            onRunSingle={(stepId) => runAll(stepId)}
          />
        ))}
      </ul>
    </div>
  );
}

function CreateRoadmapForm({ onCreated }: { onCreated: (r: Roadmap) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState([
    { title: "", agentSlug: "", prompt: "", benefit: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addStep = () =>
    setSteps((prev) => [...prev, { title: "", agentSlug: "", prompt: "", benefit: "" }]);

  const removeStep = (i: number) =>
    setSteps((prev) => prev.filter((_, idx) => idx !== i));

  const updateStep = (i: number, key: string, value: string) =>
    setSteps((prev) => prev.map((s, idx) => (idx === i ? { ...s, [key]: value } : s)));

  const submit = async () => {
    if (!title.trim() || steps.some((s) => !s.title.trim())) {
      setError("Give the roadmap a title and fill in each step title.");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await fetch("/api/roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim(),
        description: description.trim() || undefined,
        steps: steps.map((s) => ({
          title: s.title.trim(),
          agentSlug: s.agentSlug || undefined,
          prompt: s.prompt.trim() || undefined,
          benefit: s.benefit.trim() || undefined,
        })),
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to create");
      return;
    }
    const data = await res.json();
    onCreated(data.roadmap);
    setOpen(false);
    setTitle("");
    setDescription("");
    setSteps([{ title: "", agentSlug: "", prompt: "", benefit: "" }]);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-8 border border-dashed border-white/10 px-6 py-4 text-sm text-ink-400 transition hover:border-white/20 hover:text-ink-200 w-full text-center"
      >
        + New roadmap
      </button>
    );
  }

  const inputCls =
    "w-full border border-white/10 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none transition focus:border-accent/60";

  return (
    <div className="mt-8 border border-white/10 bg-ink-950 p-6 space-y-5">
      <h3 className="text-sm font-semibold text-ink-100">New Roadmap</h3>

      <div className="space-y-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputCls}
          placeholder="Roadmap title (e.g. Q2 Growth Plan)"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputCls}
          placeholder="Description (optional)"
        />
      </div>

      <div className="space-y-3">
        <span className="block text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-400">
          Steps
        </span>
        {steps.map((s, i) => (
          <div key={i} className="border border-white/5 bg-ink-900 p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[0.65rem] tabular-nums text-ink-600 w-4">{i + 1}</span>
              <input
                value={s.title}
                onChange={(e) => updateStep(i, "title", e.target.value)}
                className="flex-1 border border-white/10 bg-ink-800 px-3 py-1.5 text-sm text-ink-50 outline-none focus:border-accent/60"
                placeholder="Step title"
              />
              {steps.length > 1 && (
                <button
                  onClick={() => removeStep(i)}
                  className="text-xs text-ink-600 hover:text-state-error-fg"
                >
                  ✕
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pl-6">
              <select
                value={s.agentSlug}
                onChange={(e) => updateStep(i, "agentSlug", e.target.value)}
                className="border border-white/10 bg-ink-800 px-2 py-1.5 text-xs text-ink-300 outline-none"
              >
                <option value="">No agent (manual step)</option>
                {AGENTS.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
              <input
                value={s.benefit}
                onChange={(e) => updateStep(i, "benefit", e.target.value)}
                className="border border-white/10 bg-ink-800 px-2 py-1.5 text-xs text-ink-300 outline-none"
                placeholder="Expected result (optional)"
              />
            </div>
            {s.agentSlug && (
              <div className="pl-6">
                <textarea
                  rows={2}
                  value={s.prompt}
                  onChange={(e) => updateStep(i, "prompt", e.target.value)}
                  className="w-full border border-white/10 bg-ink-800 px-2 py-1.5 text-xs text-ink-300 outline-none focus:border-accent/60"
                  placeholder="Prompt for the agent (what should it do/analyze/write?)"
                />
              </div>
            )}
          </div>
        ))}
        <button
          onClick={addStep}
          className="text-xs text-ink-500 hover:text-accent transition"
        >
          + Add step
        </button>
      </div>

      {error && <p className="text-xs text-state-error-fg">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          onClick={submit}
          disabled={saving}
          className="bg-accent px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:opacity-60"
        >
          {saving ? "Creating…" : "Create Roadmap"}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="text-xs text-ink-500 hover:text-ink-200 transition"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function ImportRoadmapButton({ onImported }: { onImported: (r: Roadmap) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setImporting(true);
      setError(null);
      const form = new FormData();
      form.append("file", file);
      try {
        const res = await fetch("/api/roadmap/import", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Import failed");
        } else {
          onImported(data.roadmap);
        }
      } catch {
        setError("Import failed. Please try again.");
      } finally {
        setImporting(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [onImported],
  );

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".tsx,.ts,.json"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={importing}
        className="flex items-center gap-2 border border-white/10 bg-white/[0.02] px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-ink-300 transition hover:border-accent/40 hover:text-accent disabled:opacity-50"
        title="Import a canvas TSX, ROADMAP.json, or any .tsx file to auto-populate steps"
      >
        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
        {importing ? "Importing…" : "Import from TSX / JSON"}
      </button>
      {error && <p className="mt-2 text-xs text-state-error-fg">{error}</p>}
    </div>
  );
}

function TemplateDownloads() {
  return (
    <div className="flex items-center gap-2">
      <a
        href="/api/roadmap/templates/strategy"
        className="border border-white/10 bg-white/[0.02] px-3 py-2 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-300 transition hover:border-accent/40 hover:text-accent"
      >
        Download Strategy TSX
      </a>
      <a
        href="/api/roadmap/templates/roadmap"
        className="border border-white/10 bg-white/[0.02] px-3 py-2 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-ink-300 transition hover:border-accent/40 hover:text-accent"
      >
        Download Roadmap TSX
      </a>
    </div>
  );
}

export function RoadmapDashboard({ initialRoadmaps, isPro }: Props) {
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>(initialRoadmaps);

  const onCreated = useCallback((r: Roadmap) => {
    setRoadmaps((prev) => [r, ...prev]);
  }, []);

  const onDelete = useCallback((id: string) => {
    setRoadmaps((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return (
    <div className="mt-10 space-y-6">
      {!isPro && (
        <div className="border border-white/10 bg-ink-900 px-4 py-3">
          <p className="text-xs text-ink-300">
            <strong className="text-accent">Pro feature</strong> — Roadmap auto-run with agents is available on the{" "}
            <a href="/pricing" className="text-accent underline-offset-2 hover:underline">
              Pro plan
            </a>
            . You can still create roadmaps and mark steps manually.
          </p>
        </div>
      )}

      {/* Import bar */}
      <div className="flex items-center justify-between border border-white/5 bg-ink-950 px-5 py-4">
        <div>
          <p className="text-xs font-medium text-ink-200">Import from file</p>
          <p className="mt-0.5 text-[0.7rem] text-ink-500">
            Upload ELEVIQ-ROADMAP-IMPORT.tsx or ROADMAP.json to auto-populate all steps
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TemplateDownloads />
          <ImportRoadmapButton onImported={onCreated} />
        </div>
      </div>

      {roadmaps.length === 0 && (
        <p className="text-sm text-ink-500">No roadmaps yet. Import a file or create one below.</p>
      )}

      {roadmaps.map((r) => (
        <RoadmapCard key={r.id} roadmap={r} isPro={isPro} onDelete={onDelete} />
      ))}

      <CreateRoadmapForm onCreated={onCreated} />
    </div>
  );
}
