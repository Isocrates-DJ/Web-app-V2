"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { useLocale } from "@/components/LocaleProvider";

type Decision = {
  id: string;
  title: string;
  summary: string;
  status: string;
  agentSlug: string;
  agentName: string;
  conversationId: string | null;
  reviewAt: string | null;
  createdAt: string;
};

export function DecisionList({ decisions }: { decisions: Decision[] }) {
  const router = useRouter();
  const { tr } = useLocale();
  const d = tr.decisions;

  const [busyId, setBusyId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function setStatus(id: string, status: "active" | "shipped" | "abandoned") {
    setBusyId(id);
    await fetch(`/api/decisions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusyId(null);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm(d.deleteConfirm)) return;
    setBusyId(id);
    await fetch(`/api/decisions/${id}`, { method: "DELETE" });
    setBusyId(null);
    router.refresh();
  }

  function statusLabel(status: string) {
    if (status === "shipped") return d.statusShipped;
    if (status === "abandoned") return d.statusAbandoned;
    return d.statusActive;
  }

  return (
    <div className="mt-10 grid gap-px bg-white/5">
      {decisions.map((dec, i) => {
        const isOpen = expanded === dec.id;
        const statusColor =
          dec.status === "shipped"
            ? "text-accent"
            : dec.status === "abandoned"
              ? "text-ink-500"
              : "text-accent";
        const statusDot =
          dec.status === "shipped"
            ? "bg-accent"
            : dec.status === "abandoned"
              ? "bg-ink-500"
              : "bg-accent";
        const num = String(i + 1).padStart(3, "0");

        return (
          <div
            key={dec.id}
            className={`relative bg-ink-950 p-6 transition ${
              dec.status === "abandoned" ? "opacity-50" : "hover:bg-ink-900/60"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500">
                  <span className="tabular-nums text-ink-400">D-{num}</span>
                  <span aria-hidden>·</span>
                  <span>{dec.agentName}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums">
                    {new Date(dec.createdAt).toLocaleDateString()}
                  </span>
                  <span className={`flex items-center gap-1.5 ${statusColor}`}>
                    <span aria-hidden className={`h-1.5 w-1.5 ${statusDot}`} />
                    {statusLabel(dec.status)}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-semibold tracking-tight text-ink-50">
                  {dec.title}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[0.7rem] font-medium uppercase tracking-[0.12em]">
                {dec.status !== "shipped" && (
                  <button
                    disabled={busyId === dec.id}
                    onClick={() => setStatus(dec.id, "shipped")}
                    className="border border-accent/40 bg-accent/10 px-3 py-1.5 text-accent transition hover:bg-accent/20 disabled:opacity-50"
                  >
                    {d.markShipped}
                  </button>
                )}
                {dec.status !== "active" && (
                  <button
                    disabled={busyId === dec.id}
                    onClick={() => setStatus(dec.id, "active")}
                    className="border border-white/15 px-3 py-1.5 text-ink-200 transition hover:border-white/30 disabled:opacity-50"
                  >
                    {d.reactivate}
                  </button>
                )}
                {dec.status !== "abandoned" && (
                  <button
                    disabled={busyId === dec.id}
                    onClick={() => setStatus(dec.id, "abandoned")}
                    className="border border-white/15 px-3 py-1.5 text-ink-300 transition hover:border-white/30 disabled:opacity-50"
                  >
                    {d.drop}
                  </button>
                )}
                <button
                  disabled={busyId === dec.id}
                  onClick={() => remove(dec.id)}
                  className="border border-state-error/30 bg-state-error/5 px-3 py-1.5 text-state-error-fg transition hover:bg-state-error/10 disabled:opacity-50"
                  aria-label={d.delete}
                >
                  {d.delete}
                </button>
              </div>
            </div>

            {isOpen ? (
              <div className="prose-chat mt-4 text-sm text-ink-100">
                <ReactMarkdown>{dec.summary}</ReactMarkdown>
              </div>
            ) : (
              <p className="mt-3 line-clamp-3 text-sm text-ink-200">{dec.summary}</p>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink-500">
              <button
                onClick={() => setExpanded(isOpen ? null : dec.id)}
                className="transition hover:text-ink-100"
              >
                {isOpen ? d.showLess : d.showMore}
              </button>
              {dec.conversationId && (
                <Link
                  href={`/dashboard/agents/${dec.agentSlug}?c=${dec.conversationId}`}
                  className="text-accent transition hover:text-accent-soft"
                >
                  {d.openConversation}
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
