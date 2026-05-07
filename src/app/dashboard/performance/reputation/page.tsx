import { SectionHeader } from "@/components/performance/SectionHeader";
import { TrendChart } from "@/components/performance/TrendChart";
import {
  HERO_METRICS,
  RATING_TREND,
  RECENT_REVIEWS,
} from "@/lib/integrations/mocks/performance-fixture";

export const dynamic = "force-dynamic";

const ratingMetric = HERO_METRICS.find((m) => m.key === "review_rating");

function StarRow({ rating, size = 14 }: { rating: number; size?: number }) {
  // Five solid squares (filled = accent, empty = white/10). Sharp blocks match the spec aesthetic.
  return (
    <div className="inline-flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          aria-hidden
          className={i < Math.round(rating) ? "bg-accent" : "bg-white/10"}
          style={{ width: size, height: size }}
        />
      ))}
    </div>
  );
}

function relativeDate(iso: string) {
  const days = Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return `${Math.round(days / 30)}mo ago`;
}

export default function ReputationPage() {
  const reviewCount = 142; // mock; real number lives in MetricSnapshot once GBP is wired.
  const avg = ratingMetric?.value ?? 0;

  return (
    <div className="space-y-12">
      <SectionHeader
        code="05"
        label="Reputation"
        description="Google Business Profile rating, review count, and recent reviews."
      />

      {/* Top stats */}
      <div className="grid gap-px bg-white/5 lg:grid-cols-3">
        <div className="bg-ink-950/80 backdrop-blur-sm p-6">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            R-01 · Average rating
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
              {avg.toFixed(1)}
            </span>
            <span className="text-sm text-ink-400">/ 5.0</span>
          </div>
          <div className="mt-4">
            <StarRow rating={avg} size={16} />
          </div>
        </div>

        <div className="bg-ink-950/80 backdrop-blur-sm p-6">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            R-02 · Total reviews
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
              {reviewCount}
            </span>
            <span className="text-sm text-ink-400">all-time</span>
          </div>
        </div>

        <div className="bg-ink-950/80 backdrop-blur-sm p-6">
          <div className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            R-03 · 30-day reviews
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
              8
            </span>
            <span className="text-sm text-state-success-fg">▲ 33.3%</span>
          </div>
        </div>
      </div>

      {/* Rating trend */}
      <section>
        <SectionHeader code="05.1" label="Rating trend · last 90 days" />
        <div className="mt-6 bg-ink-950/80 backdrop-blur-sm p-6">
          <TrendChart data={RATING_TREND} valueDecimals={2} />
        </div>
      </section>

      {/* Recent reviews */}
      <section>
        <SectionHeader code="05.2" label="Recent reviews" />
        <ul className="mt-6 grid gap-px bg-white/5">
          {RECENT_REVIEWS.map((r) => (
            <li key={r.id} className="bg-ink-950/80 backdrop-blur-sm p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <StarRow rating={r.rating} />
                  <span className="text-sm font-medium text-ink-100">{r.author}</span>
                </div>
                <span className="text-[0.7rem] uppercase tracking-[0.18em] text-ink-500 tabular-nums">
                  {relativeDate(r.publishedAt)}
                </span>
              </div>
              <p className="mt-3 max-w-3xl text-sm text-ink-300">{r.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
