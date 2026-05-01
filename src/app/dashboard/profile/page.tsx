import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProfileForm } from "@/components/ProfileForm";
import { DocumentUpload } from "@/components/DocumentUpload";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export default async function ProfilePage() {
  const user = await requireUser();
  const locale = await getLocale();
  const tr = t(locale);

  const [profile] = await Promise.all([
    prisma.businessProfile.findUnique({ where: { userId: user.id } }),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
        <span className="h-1.5 w-1.5 bg-accent" />
        {tr.profile.kicker}
      </div>
      <h1 className="mt-3 text-balance text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink-50">
        {tr.profile.headline}
      </h1>
      <p className="mt-4 max-w-2xl text-ink-300">{tr.profile.intro}</p>

      <ProfileForm
        initial={{
          businessName: profile?.businessName ?? "",
          oneLiner: profile?.oneLiner ?? "",
          whatYouSell: profile?.whatYouSell ?? "",
          idealClient: profile?.idealClient ?? "",
          stage: profile?.stage ?? "",
          monthlyRevenue: profile?.monthlyRevenue ?? "",
          positioning: profile?.positioning ?? "",
          topChallenges: profile?.topChallenges ?? "",
          goals90Days: profile?.goals90Days ?? "",
          additionalContext: profile?.additionalContext ?? "",
        }}
      />

      <DocumentUpload isPro={user.isPro} />
    </div>
  );
}
