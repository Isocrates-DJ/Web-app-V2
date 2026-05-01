"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  async function onLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }
  return (
    <button
      onClick={onLogout}
      className="text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink-400 transition hover:text-accent"
    >
      Log out
    </button>
  );
}
