import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";

export async function NavBar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Logo />
        <nav className="flex items-center gap-7 text-[0.8rem] font-medium uppercase tracking-[0.14em] text-ink-300">
          <LanguageSwitcher />
          <Link href="/pricing" className="transition hover:text-accent">
            Pricing
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" className="transition hover:text-accent">
                Dashboard
              </Link>
              <span className="hidden text-[0.7rem] tracking-[0.1em] text-ink-500 md:inline">
                {user.email}
              </span>
            </>
          ) : (
            <>
              <Link href="/login" className="transition hover:text-accent">
                Log in
              </Link>
              <Link
                href="/signup"
                className="bg-accent px-4 py-2 text-[0.75rem] font-semibold tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
              >
                Start free
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
