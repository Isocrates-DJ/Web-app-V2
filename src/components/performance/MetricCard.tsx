import { TrendSparkline } from "./TrendSparkline";

interface MetricCardProps {
  code: string;
  label: string;
  value: number;
  unit?: "count" | "percent" | "rating" | "currency" | "seconds";
  deltaPct: number;
  // For metrics where lower is better (bounce rate, position), this flips the green/red.
  higherIsBetter?: boolean;
  trend?: { value: number }[];
  meta?: string;
}

function formatValue(value: number, unit: MetricCardProps["unit"]): string {
  if (unit === "rating") return value.toFixed(1);
  if (unit === "percent") return `${value.toFixed(1)}%`;
  if (unit === "currency") return value.toLocaleString("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  if (unit === "seconds") {
    const m = Math.floor(value / 60);
    const s = Math.round(value % 60);
    return `${m}m ${s}s`;
  }
  // Compact thousands with k/M for large counts; tabular-nums handle the rest.
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(0)}k`;
  return value.toLocaleString("en-US");
}

export function MetricCard({
  code,
  label,
  value,
  unit = "count",
  deltaPct,
  higherIsBetter = true,
  trend,
  meta,
}: MetricCardProps) {
  const directionUp = deltaPct >= 0;
  const isPositive = higherIsBetter ? directionUp : !directionUp;
  // Color the delta only when meaningful; near-zero deltas stay neutral so the eye doesn't snag.
  const deltaColor =
    Math.abs(deltaPct) < 0.5 ? "text-ink-400" : isPositive ? "text-state-success-fg" : "text-state-error-fg";
  const arrow = directionUp ? "▲" : "▼";

  return (
    <div className="bg-ink-950/80 backdrop-blur-sm p-6">
      <div className="flex items-center justify-between text-[0.7rem] font-medium uppercase tracking-[0.22em] text-ink-500">
        <span>
          {code} · {label}
        </span>
        {meta && <span className="text-ink-500">{meta}</span>}
      </div>

      <div className="mt-5 flex items-baseline gap-3">
        <span className="text-3xl font-semibold tracking-[-0.02em] text-ink-50 tabular-nums">
          {formatValue(value, unit)}
        </span>
        <span className={`text-xs font-medium tabular-nums ${deltaColor}`}>
          {arrow} {Math.abs(deltaPct).toFixed(1)}%
        </span>
      </div>

      {trend && trend.length > 0 && (
        <div className="mt-5 text-accent">
          <TrendSparkline values={trend.map((p) => p.value)} width={240} height={32} />
        </div>
      )}
    </div>
  );
}
