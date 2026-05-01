import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { OnboardingFlow } from "@/components/OnboardingFlow";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: { force?: string };
}) {
  const user = await requireUser();

  if (user.onboardedAt && !searchParams.force) {
    redirect("/dashboard");
  }

  const profile = await prisma.businessProfile.findUnique({ where: { userId: user.id } });

  return (
    <OnboardingFlow
      firstName={user.name?.split(" ")[0] ?? null}
      initial={{
        oneLiner: profile?.oneLiner ?? "",
        whatYouSell: profile?.whatYouSell ?? "",
        idealClient: profile?.idealClient ?? "",
        topChallenges: profile?.topChallenges ?? "",
      }}
    />
  );
}
