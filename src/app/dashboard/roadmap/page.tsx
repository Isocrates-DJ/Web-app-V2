import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { RoadmapDashboard } from "@/components/RoadmapDashboard";

export default async function RoadmapPage() {
  const user = await requireUser();

  const raw = await prisma.roadmap.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  const roadmaps = raw.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    steps: r.steps.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      completedAt: s.completedAt?.toISOString() ?? null,
    })),
  }));

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
        <span className="h-1.5 w-1.5 bg-accent" />
        Automation
      </div>
      <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
        Project Roadmaps
      </h1>
      <p className="mt-4 max-w-2xl text-ink-300">
        Create a roadmap with ordered steps. Each step can be run manually or automatically by an
        agent — one after another until complete or until your message limit is reached.
      </p>

      <RoadmapDashboard
        initialRoadmaps={roadmaps}
        isPro={user.isPro}
      />
    </div>
  );
}
