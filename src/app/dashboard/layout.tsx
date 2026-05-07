import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getTier } from "@/lib/rate-limit";
import { Logo } from "@/components/Logo";
import { LogoutButton } from "@/components/LogoutButton";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { getUserWorkspaces, getActiveWorkspaceId, WORKSPACE_LIMITS } from "@/lib/workspace";
import { SynthwaveBackground } from "@/components/SynthwaveBackground";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const tier = getTier(user);
  const [workspaces, activeWorkspaceId] = await Promise.all([
    getUserWorkspaces(user.id),
    Promise.resolve(getActiveWorkspaceId()),
  ]);
  const canCreate = workspaces.length < WORKSPACE_LIMITS[tier];

  return (
    <>
      <SynthwaveBackground />

      {/* All dashboard content sits above the canvas (z-index 2+) */}
      <div className="relative min-h-screen" style={{ zIndex: 2 }}>
        <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
            <div className="flex items-center gap-8">
              <Logo href="/dashboard" />
              <nav className="hidden items-center gap-5 text-sm text-ink-300 md:flex">
                <Link href="/dashboard" className="hover:text-ink-50 transition">
                  Agents
                </Link>
                <Link href="/dashboard/agent-library" className="hover:text-ink-50 transition">
                  Library
                </Link>
                <Link href="/dashboard/performance" className="hover:text-ink-50 transition">
                  Performance
                </Link>
                <Link href="/dashboard/decisions" className="hover:text-ink-50 transition">
                  Decisions
                </Link>
                {/* Roadmap (/dashboard/roadmap) intentionally not linked in nav for V1 — feature still deployed for internal/testing use */}
                <Link href="/dashboard/profile" className="hover:text-ink-50 transition">
                  Profile
                </Link>
                <Link href="/pricing" className="hover:text-ink-50 transition">
                  Pricing
                </Link>
              </nav>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <div className="hidden md:flex">
                <WorkspaceSwitcher
                  workspaces={workspaces}
                  activeWorkspaceId={activeWorkspaceId}
                  canCreate={canCreate}
                  tier={tier}
                />
              </div>
              <span className="hidden text-ink-500 md:inline">{user.email}</span>
              <LanguageSwitcher />
              <LogoutButton />
            </div>
          </div>
        </header>

        <main>{children}</main>
      </div>
    </>
  );
}
