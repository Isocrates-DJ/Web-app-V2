"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";

type Workspace = { id: string; name: string };

type Props = {
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  canCreate: boolean;
  tier: string;
};

export function WorkspaceSwitcher({ workspaces, activeWorkspaceId, canCreate, tier }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const isPersonal = !activeWorkspaceId;
  const activeWorkspace = workspaces.find((ws) => ws.id === activeWorkspaceId);
  const activeLabel = isPersonal ? "Personal" : (activeWorkspace?.name ?? "Workspace");

  async function switchTo(workspaceId: string | null) {
    setLoading(true);
    setOpen(false);
    await fetch("/api/workspaces/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    router.refresh();
    setLoading(false);
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Trigger button */}
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="flex items-center gap-2 border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.15em] text-ink-200 transition hover:border-white/20 hover:text-ink-50 disabled:opacity-50"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${
            isPersonal ? "bg-accent" : "bg-accent"
          }`}
        />
        <span className="max-w-[100px] truncate">{activeLabel}</span>
        <svg
          className={`h-3 w-3 flex-shrink-0 text-ink-500 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 border border-white/10 bg-ink-950 py-1 shadow-xl z-50">
          {/* Personal */}
          <button
            onClick={() => switchTo(null)}
            disabled={loading || isPersonal}
            className={`flex w-full items-center gap-2.5 px-3 py-2 text-[0.7rem] font-medium uppercase tracking-[0.12em] transition ${
              isPersonal
                ? "text-accent cursor-default"
                : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-100"
            }`}
          >
            <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${isPersonal ? "bg-accent" : "bg-ink-600"}`} />
            Personal
            {isPersonal && (
              <svg className="ml-auto h-3 w-3" viewBox="0 0 12 12" fill="currentColor">
                <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" />
              </svg>
            )}
          </button>

          {/* Workspaces */}
          {workspaces.length > 0 && (
            <>
              <div className="mx-3 my-1 border-t border-white/5" />
              {workspaces.map((ws) => {
                const isActive = activeWorkspaceId === ws.id;
                return (
                  <button
                    key={ws.id}
                    onClick={() => switchTo(ws.id)}
                    disabled={loading || isActive}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-[0.7rem] font-medium uppercase tracking-[0.12em] transition ${
                      isActive
                        ? "text-accent cursor-default"
                        : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-100"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${isActive ? "bg-accent" : "bg-ink-600"}`} />
                    <span className="max-w-[150px] truncate">{ws.name}</span>
                    {isActive && (
                      <svg className="ml-auto h-3 w-3" viewBox="0 0 12 12" fill="currentColor">
                        <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </>
          )}

          {/* Footer actions */}
          <div className="mx-3 my-1 border-t border-white/5" />
          {canCreate ? (
            <Link
              href="/dashboard/workspaces"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 px-3 py-2 text-[0.65rem] tracking-[0.1em] text-ink-500 transition hover:bg-white/[0.04] hover:text-ink-200"
            >
              <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 2v8M2 6h8" />
              </svg>
              Manage workspaces
            </Link>
          ) : (
            <Link
              href="/pricing"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2 px-3 py-2 text-[0.65rem] tracking-[0.1em] text-accent/60 transition hover:bg-white/[0.04] hover:text-accent"
            >
              <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 1l1.5 3.5H11l-2.75 2 1 3.5L6 8l-3.25 2 1-3.5L1 4.5h3.5z" />
              </svg>
              Upgrade for more workspaces
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
