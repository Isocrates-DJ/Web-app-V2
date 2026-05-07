import { MetricCard } from "@/components/performance/MetricCard";
import { SectionHeader } from "@/components/performance/SectionHeader";
import { TrendChart } from "@/components/performance/TrendChart";
import {
  HERO_METRICS,
  SEARCH_QUERIES,
  SESSIONS_TREND,
  TOP_PAGES,
  TRAFFIC_SOURCES,
} from "@/lib/integrations/mocks/performance-fixture";

const sessionsMetric = HERO_METRICS.find((m) => m.key === "sessions");
const conversionsMetric = HERO_METRICS.find((m) => m.key === "conversions");

export default function WebsitePage() {
  return (
    <div className="space-y-12">
      <SectionHeader
        code="02"
        label="Website"
        description="GA4 sessions, top pages and conversions, plus Search Console queries — once connected."
      />

      {/* Top KPIs */}
      <div className="grid gap-px bg-white/5 sm:grid-cols-2 lg:grid-cols-4">
        {sessionsMetric && (
          <MetricCard
            code={sessionsMetric.code}
            label="Sessions"
            value={sessionsMetric.value}
            deltaPct={sessionsMetric.deltaPct}
            trend={sessionsMetric.trend}
          />
        )}
        <MetricCard
          code="W-02"
          label="Avg. session duration"
          value={132}
          unit="seconds"
          deltaPct={2.4}
        />
        <MetricCard
          code="W-03"
          label="Bounce rate"
          value={42.1}
          unit="percent"
          deltaPct={-1.8}
          higherIsBetter={false}
        />
        {conversionsMetric && (
          <MetricCard
            code={conversionsMetric.code}
            label="Conversions"
            value={conversionsMetric.value}
            deltaPct={conversionsMetric.deltaPct}
            trend={conversionsMetric.trend}
          />
        )}
      </div>

      {/* Sessions trend */}
      <section>
        <SectionHeader code="02.1" label="Sessions · last 60 days" />
        <div className="mt-6 bg-ink-950/80 backdrop-blur-sm p-6">
          <TrendChart data={SESSIONS_TREND} />
        </div>
      </section>

      {/* Top pages + traffic sources side-by-side on desktop */}
      <div className="grid gap-12 lg:grid-cols-2">
        <section>
          <SectionHeader code="02.2" label="Top pages" />
          <ul className="mt-6 grid gap-px bg-white/5">
            {TOP_PAGES.map((p) => (
              <li
                key={p.path}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-6 bg-ink-950/80 p-4 text-sm"
              >
                <span className="truncate font-mono text-ink-100">{p.path}</span>
                <span className="text-ink-400 tabular-nums">
                  {p.sessions.toLocaleString("en-US")}
                </span>
                <span className="text-ink-500 tabular-nums">{p.bounceRatePct}%</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <SectionHeader code="02.3" label="Traffic sources" />
          <ul className="mt-6 grid gap-px bg-white/5">
            {TRAFFIC_SOURCES.map((s) => (
              <li key={s.source} className="bg-ink-950/80 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ink-100">{s.source}</span>
                  <span className="text-ink-400 tabular-nums">
                    {s.sessions.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="mt-3 h-[3px] w-full overflow-hidden bg-white/5">
                  <div className="h-full bg-accent" style={{ width: `${s.sharePct}%` }} />
                </div>
                <div className="mt-1 text-[0.7rem] uppercase tracking-[0.18em] text-ink-500 tabular-nums">
                  {s.sharePct}% share
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Search Console queries */}
      <section>
        <SectionHeader
          code="02.4"
          label="Search queries"
          description="From Google Search Console. Connect the integration to see your own data."
        />
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
                <th className="border-b border-white/5 py-3 pr-4 font-medium">Query</th>
                <th className="border-b border-white/5 py-3 pr-4 text-right font-medium">Clicks</th>
                <th className="border-b border-white/5 py-3 pr-4 text-right font-medium">Impr.</th>
                <th className="border-b border-white/5 py-3 pr-4 text-right font-medium">CTR</th>
                <th className="border-b border-white/5 py-3 pr-4 text-right font-medium">Pos.</th>
              </tr>
            </thead>
            <tbody>
              {SEARCH_QUERIES.map((q) => (
                <tr key={q.query} className="border-b border-white/5 last:border-0">
                  <td className="py-3 pr-4 text-ink-100">{q.query}</td>
                  <td className="py-3 pr-4 text-right text-ink-300 tabular-nums">
                    {q.clicks.toLocaleString("en-US")}
                  </td>
                  <td className="py-3 pr-4 text-right text-ink-400 tabular-nums">
                    {q.impressions.toLocaleString("en-US")}
                  </td>
                  <td className="py-3 pr-4 text-right text-ink-300 tabular-nums">
                    {q.ctrPct.toFixed(1)}%
                  </td>
                  <td className="py-3 pr-4 text-right text-ink-300 tabular-nums">
                    {q.position.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
