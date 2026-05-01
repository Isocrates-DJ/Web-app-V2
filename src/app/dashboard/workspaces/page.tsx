import { requireUser } from "@/lib/auth";
import { getTier } from "@/lib/rate-limit";
import { getUserWorkspaces, getActiveWorkspaceId, WORKSPACE_LIMITS } from "@/lib/workspace";
import { WorkspaceManager } from "@/components/WorkspaceManager";
import { profileCompletenessPct } from "@/lib/context";

export default async function WorkspacesPage() {
  const user = await requireUser();
  const tier = getTier(user);
  const limit = WORKSPACE_LIMITS[tier];
  const [workspaces, activeWorkspaceId] = await Promise.all([
    getUserWorkspaces(user.id),
    Promise.resolve(getActiveWorkspaceId()),
  ]);
  const canCreate = workspaces.length < limit;

  const completenessMap: Record<string, number> = {};
  for (const ws of workspaces) {
    completenessMap[ws.id] = profileCompletenessPct({
      businessName: ws.businessName,
      oneLiner: ws.oneLiner,
      whatYouSell: ws.whatYouSell,
      idealClient: ws.idealClient,
      stage: ws.stage,
      monthlyRevenue: ws.monthlyRevenue,
      positioning: ws.positioning,
      topChallenges: ws.topChallenges,
      goals90Days: ws.goals90Days,
      additionalContext: ws.additionalContext,
    });
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-10">
        <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
          <span className="h-1.5 w-1.5 bg-accent" />
          Workspaces
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink-50">
          Business Workspaces
        </h1>
        <p className="mt-2 max-w-xl text-sm text-ink-300">
          Each workspace is a separate business context. Agents use the workspace profile when active — perfect for managing multiple clients or business lines.
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-ink-300">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              tier === "builder" ? "bg-accent" : tier === "pro" ? "bg-accent" : "bg-ink-400"
            }`}
          />
          <span className="capitalize">{tier}</span>
          <span className="text-ink-500">·</span>
          <span className="tabular-nums">{workspaces.length} / {limit} workspace{limit !== 1 ? "s" : ""}</span>
        </div>
      </div>

      {limit === 0 ? (
        <div className="border border-accent/30 bg-accent/5 p-6">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent mb-2">
            Pro feature
          </div>
          <h3 className="text-lg font-semibold tracking-tight text-ink-50">
            Workspaces require Pro or Builder
          </h3>
          <p className="mt-1 text-sm text-ink-300 max-w-md">
            Upgrade to Pro to unlock 1 workspace, or Builder for 3. Each workspace has its own business profile and conversation history.
          </p>
          <a
            href="/pricing"
            className="mt-5 inline-block bg-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft"
          >
            See pricing →
          </a>
        </div>
      ) : (
        <WorkspaceManager
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
          canCreate={canCreate}
          limit={limit}
          completenessMap={completenessMap}
        />
      )}
    </div>
  );
}
