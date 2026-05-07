// Pure-SVG sparkline. Renders on the server, no JS runtime cost.
// Accepts a list of values; we discard the dates because the spark only conveys shape.

export function TrendSparkline({
  values,
  width = 96,
  height = 24,
  stroke = "currentColor",
}: {
  values: number[];
  width?: number;
  height?: number;
  stroke?: string;
}) {
  if (!values.length) {
    return (
      <svg width={width} height={height} aria-hidden>
        <line
          x1={0}
          x2={width}
          y1={height / 2}
          y2={height / 2}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={1}
        />
      </svg>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = values.length > 1 ? width / (values.length - 1) : 0;

  // Map (i, v) → (x, y) with 1px top/bottom inset so the stroke isn't clipped.
  const points = values.map((v, i) => {
    const x = i * stepX;
    const y = height - 1 - ((v - min) / range) * (height - 2);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  return (
    <svg width={width} height={height} aria-hidden className="overflow-visible">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(" ")}
      />
    </svg>
  );
}
