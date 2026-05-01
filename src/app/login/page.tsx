"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, LogoMark } from "@/components/Logo";
import { useLocale } from "@/components/LocaleProvider";

export default function LoginPage() {
  const router = useRouter();
  const { tr } = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: tr.auth.genericError }));
      setError(data.error ?? tr.auth.genericError);
      setLoading(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 -bottom-20 text-accent/[0.05]"
      >
        <LogoMark className="h-[520px] w-[624px]" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="relative border border-white/10 bg-ink-900/60 p-8 backdrop-blur-sm">
          <CornerMarker />
          <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
            <span className="h-1.5 w-1.5 bg-accent" />
            {tr.auth.loginKicker}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-ink-50">
            {tr.auth.loginHeadline}
          </h1>
          <p className="mt-2 text-sm text-ink-300">{tr.auth.loginIntro}</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300">
                {tr.auth.email}
              </span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-300">
                {tr.auth.password}
              </span>
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className={inputCls}
              />
            </label>

            {error && (
              <div className="border border-state-error/30 bg-state-error/10 px-3 py-2 text-sm text-state-error-fg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent py-3 text-sm font-semibold uppercase tracking-[0.1em] text-ink-950 transition hover:bg-accent-soft disabled:opacity-60"
            >
              {loading ? tr.auth.loginSubmitting : tr.auth.loginSubmit}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-300">
            {tr.auth.noAccount}{" "}
            <Link href="/signup" className="font-medium text-accent hover:underline">
              {tr.auth.createOne}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

function CornerMarker() {
  return (
    <>
      <span aria-hidden className="absolute left-0 top-0 h-3 w-3 border-l border-t border-accent/60" />
      <span aria-hidden className="absolute right-0 top-0 h-3 w-3 border-r border-t border-accent/60" />
      <span aria-hidden className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-accent/60" />
      <span aria-hidden className="absolute bottom-0 right-0 h-3 w-3 border-b border-r border-accent/60" />
    </>
  );
}

const inputCls =
  "w-full border border-white/10 bg-ink-950 px-3.5 py-2.5 text-ink-50 outline-none transition focus:border-accent/60 focus:ring-1 focus:ring-accent/30";
