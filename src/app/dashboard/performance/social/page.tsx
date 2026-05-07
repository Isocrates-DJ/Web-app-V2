import { SectionHeader } from "@/components/performance/SectionHeader";
import { StatusDot } from "@/components/performance/StatusDot";
import { TrendSparkline } from "@/components/performance/TrendSparkline";
import { TrendChart } from "@/components/performance/TrendChart";
import { CHANNEL_CARDS } from "@/lib/integrations/mocks/performance-fixture";

export const dynamic = "force-dynamic";

// Phase 1 ships the channel cards + a static "compare" trend overlay built from
// the connected channels. The interactive toggle lands in Phase 4 alongside real data.

function ChannelCard({ card }: { card: (typeof CHANNEL_CARDS)[number] }) {
  const connected = card.status === "connected";

  return (
    <div className="bg-ink-950/80 backdrop-blur-sm p-6">
      <div className="flex items-center justify-between text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
        <span>{card.displayName}</span>
        <span className="inline-flex items-center gap-2">
          <StatusDot status={card.status} />
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>

      {connected ? (
        <>
          <div className="mt-5 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
              {card.followers.toLocaleString("en-US")}
            </span>
            <span className="text-sm text-ink-400">followers</span>
            <span
              className={`ml-2 text-xs tabular-nums ${
                card.followerGrowthPct >= 0 ? "text-state-success-fg" : "text-state-error-fg"
              }`}
            >
              {card.followerGrowthPct >= 0 ? "▲" : "▼"} {Math.abs(card.followerGrowthPct).toFixed(1)}%
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-px bg-white/5">
            <div className="bg-ink-950/60 p-3">
              <div className="text-[0.65rem] uppercase tracking-[0.22em] text-ink-500">Engagement</div>
              <div className="mt-2 text-base font-semibold text-ink-100 tabular-nums">
                {card.engagementRatePct.toFixed(1)}%
              </div>
            </div>
            <div className="bg-ink-950/60 p-3">
              <div className="text-[0.65rem] uppercase tracking-[0.22em] text-ink-500">Reach</div>
              <div className="mt-2 text-base font-semibold text-ink-100 tabular-nums">
                {(card.postReach / 1000).toFixed(0)}k
              </div>
            </div>
          </div>

          <div className="mt-5 text-accent">
            <TrendSparkline values={card.trend.map((p) => p.value)} width={320} height={36} />
          </div>

          {card.topPost && (
            <div className="mt-5 border-t border-white/5 pt-4">
              <div className="text-[0.65rem] uppercase tracking-[0.22em] text-ink-500">Top post</div>
              <a
                href={card.topPost.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block text-sm text-ink-100 transition hover:text-accent"
              >
                {card.topPost.title}
              </a>
              <div className="mt-1 text-xs text-ink-400 tabular-nums">
                {card.topPost.engagement.toLocaleString("en-US")} engagements
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="mt-5 flex flex-col gap-4">
          <p className="text-sm text-ink-400">
            Connect this channel from{" "}
            <a className="text-ink-200 underline-offset-4 hover:text-accent hover:underline" href="/dashboard/performance/connections">
              Connections
            </a>{" "}
            to start syncing.
          </p>
          <div className="h-9 w-full bg-white/[0.03]" aria-hidden />
        </div>
      )}
    </div>
  );
}

export default function SocialPage() {
  const connected = CHANNEL_CARDS.filter((c) => c.status === "connected");

  // Crude aggregate trend: sum of connected channels per day.
  // Phase 4 replaces this with a real per-channel comparison view + toggles.
  const compareTrend = connected[0]?.trend.map((point, i) => ({
    date: point.date,
    value: connected.reduce((sum, c) => sum + (c.trend[i]?.value ?? 0), 0),
  })) ?? [];

  return (
    <div className="space-y-12">
      <SectionHeader
        code="03"
        label="Social channels"
        description="Per-channel snapshots. Phase 4 adds an interactive compare toggle and top-post grid."
      />

      <div className="grid gap-px bg-white/5 lg:grid-cols-2 xl:grid-cols-3">
        {CHANNEL_CARDS.map((card) => (
          <ChannelCard key={card.channel} card={card} />
        ))}
      </div>

      <section>
        <SectionHeader code="03.1" label="Combined follower trend" />
        <div className="mt-6 bg-ink-950/80 backdrop-blur-sm p-6">
          <TrendChart data={compareTrend} />
        </div>
      </section>
    </div>
  );
}
