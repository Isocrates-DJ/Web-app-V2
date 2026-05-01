import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { profileCompletenessPct } from "@/lib/context";
import { WorkspaceProfileForm } from "@/components/WorkspaceProfileForm";

export default async function WorkspaceProfilePage({
  params,
}: {
  params: { id: string };
}) {
  const user = await requireUser();

  const workspace = await prisma.workspace.findFirst({
    where: { id: params.id, userId: user.id },
  });

  if (!workspace) notFound();

  const completeness = profileCompletenessPct({
    businessName: workspace.businessName,
    oneLiner: workspace.oneLiner,
    whatYouSell: workspace.whatYouSell,
    idealClient: workspace.idealClient,
    stage: workspace.stage,
    monthlyRevenue: workspace.monthlyRevenue,
    positioning: workspace.positioning,
    topChallenges: workspace.topChallenges,
    goals90Days: workspace.goals90Days,
    additionalContext: workspace.additionalContext,
  });

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      {/* Breadcrumb */}
      <div className="mb-8 flex items-center gap-2 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink-500">
        <Link href="/dashboard/workspaces" className="transition hover:text-ink-200">
          Workspaces
        </Link>
        <span>/</span>
        <span className="text-ink-300 truncate max-w-[200px]">{workspace.name}</span>
        <span>/</span>
        <span className="text-ink-400">Profile</span>
      </div>

      {/* Header */}
      <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
        <span className="h-1.5 w-1.5 bg-accent" />
        Workspace profile
      </div>
      <h1 className="mt-3 text-balance text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
        {workspace.name}
      </h1>
      <p className="mt-3 max-w-xl text-sm text-ink-300">
        Fill in this workspace's business context. Agents will use it whenever this workspace is active — overriding your personal profile.
      </p>

      {/* Completeness hint */}
      {completeness < 60 && (
        <div className="mt-6 flex items-start gap-3 border border-accent/20 bg-accent/5 px-4 py-3">
          <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 bg-accent" />
          <p className="text-xs text-ink-300">
            <span className="font-medium text-ink-100">Profile is {completeness}% complete.</span>{" "}
            Agents will have limited context until you fill in the key fields below.
          </p>
        </div>
      )}

      <WorkspaceProfileForm
        workspaceId={workspace.id}
        initial={{
          name: workspace.name,
          description: workspace.description ?? "",
          businessName: workspace.businessName ?? "",
          oneLiner: workspace.oneLiner ?? "",
          whatYouSell: workspace.whatYouSell ?? "",
          idealClient: workspace.idealClient ?? "",
          stage: workspace.stage ?? "",
          monthlyRevenue: workspace.monthlyRevenue ?? "",
          positioning: workspace.positioning ?? "",
          topChallenges: workspace.topChallenges ?? "",
          goals90Days: workspace.goals90Days ?? "",
          additionalContext: workspace.additionalContext ?? "",
        }}
      />
    </div>
  );
}
