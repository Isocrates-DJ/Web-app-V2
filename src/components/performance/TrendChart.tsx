"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TrendChartProps {
  data: { date: string; value: number }[];
  height?: number;
  // Decimal places for y-axis + tooltip values (default: locale integer).
  valueDecimals?: number;
}

const ACCENT = "#E8A33D"; // tailwind accent.DEFAULT — kept inline so Recharts can read it
const ACCENT_FADED = "rgba(232,163,61,0.18)";
const GRID = "rgba(255,255,255,0.06)";
const AXIS = "#5C5C65"; // ink-500

const defaultFormat = (n: number) => n.toLocaleString("en-US");

const tickStyle = {
  fill: AXIS,
  fontSize: 10,
  fontVariantNumeric: "tabular-nums" as const,
  letterSpacing: "0.08em",
};

// Compact MMM-DD label. Avoids a date lib for a 6-character format.
function formatTickDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function TrendChart({ data, height = 220, valueDecimals }: TrendChartProps) {
  const formatValue = valueDecimals !== undefined
    ? (n: number) => n.toFixed(valueDecimals)
    : defaultFormat;
  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="elvqAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ACCENT_FADED} />
              <stop offset="100%" stopColor="rgba(232,163,61,0)" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="date"
            tick={tickStyle}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tickFormatter={formatTickDate}
            minTickGap={32}
          />
          <YAxis
            tick={tickStyle}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            width={42}
            tickFormatter={formatValue}
          />
          <Tooltip
            cursor={{ stroke: AXIS, strokeDasharray: "2 2" }}
            contentStyle={{
              background: "#0A0A0B",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 0,
              fontSize: 12,
              padding: "8px 10px",
            }}
            labelStyle={{
              color: "#8A8A93",
              fontSize: 10,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              marginBottom: 4,
            }}
            itemStyle={{ color: "#F5F5F7", fontVariantNumeric: "tabular-nums" }}
            labelFormatter={formatTickDate}
            formatter={(v: number) => [formatValue(v), "value"]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={ACCENT}
            strokeWidth={1.5}
            fill="url(#elvqAreaFill)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
