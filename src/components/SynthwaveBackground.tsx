// Static, iOS-friendly brand background.
// Matches the ELVQ website aesthetic: gold topographic curves on pure black
// with subtle data-point dots. Pure SVG — no animation, no canvas, no GPU work.

const VW = 1920;
const VH = 1080;
const NUM_LINES = 18;

// Sample a single deterministic wave shape — three sines stacked for organic feel
function sampleY(seed: number, baseY: number, x: number): number {
  const a = Math.sin(x * 0.004  + seed * 0.7) * 26;
  const b = Math.sin(x * 0.011  + seed * 1.3) * 11;
  const c = Math.sin(x * 0.0014 + seed * 0.4) * 42;
  return baseY + a + b + c;
}

// Build a smooth quadratic-bezier path for one wave line
function buildPath(seed: number, baseY: number): string {
  const step = 60;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = 0; x <= VW; x += step) {
    xs.push(x);
    ys.push(sampleY(seed, baseY, x));
  }
  let d = `M ${xs[0]} ${ys[0]}`;
  for (let i = 1; i < xs.length - 1; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    const my = (ys[i] + ys[i + 1]) / 2;
    d += ` Q ${xs[i]} ${ys[i]} ${mx} ${my}`;
  }
  d += ` L ${xs[xs.length - 1]} ${ys[ys.length - 1]}`;
  return d;
}

// ─── Pre-compute all paths and dots once at module load ──────────────────────
const HIGHLIGHT_INDICES = [9, 12]; // which lines glow brightly

type Line = { d: string; opacity: number; sw: number; highlight: boolean };
const LINES: Line[] = [];
for (let i = 0; i < NUM_LINES; i++) {
  const baseY     = (i / (NUM_LINES - 1)) * VH * 1.5 - VH * 0.25;
  const seed      = i * 1.3;
  const highlight = HIGHLIGHT_INDICES.includes(i);
  LINES.push({
    d:        buildPath(seed, baseY),
    opacity:  highlight ? 0.62 : 0.07 + (i % 5) * 0.018,
    sw:       highlight ? 1.4 : 0.7,
    highlight,
  });
}

type Dot = { cx: number; cy: number; r: number; opacity: number };
const DOTS: Dot[] = [];
// Place dots along the highlight curves — like data nodes on the topo line
for (let i = 0; i < 28; i++) {
  const lineIdx = HIGHLIGHT_INDICES[i % HIGHLIGHT_INDICES.length];
  const baseY   = (lineIdx / (NUM_LINES - 1)) * VH * 1.5 - VH * 0.25;
  const seed    = lineIdx * 1.3;
  const cx      = (i * 89) % VW + ((i * 41) % 50);
  const cy      = sampleY(seed, baseY, cx);
  DOTS.push({
    cx,
    cy,
    r:       i % 5 === 0 ? 2.6 : 1.4,
    opacity: 0.35 + (i % 3) * 0.15,
  });
}
// Scatter a few very faint dots elsewhere for depth
for (let i = 0; i < 18; i++) {
  DOTS.push({
    cx:      (i * 211) % VW,
    cy:      (i * 137 + 313) % VH,
    r:       0.9,
    opacity: 0.15 + (i % 4) * 0.05,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────
export function SynthwaveBackground() {
  return (
    <>
      {/* Pure black base with a single warm gold radial glow under the curves */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none select-none"
        style={{
          zIndex: 0,
          background:
            "radial-gradient(ellipse 70% 45% at 50% 62%, rgba(232,163,61,0.07) 0%, rgba(232,163,61,0.02) 40%, transparent 70%), #050404",
        }}
      />

      {/* SVG topography */}
      <svg
        aria-hidden
        className="fixed inset-0 h-full w-full pointer-events-none select-none"
        viewBox={`0 0 ${VW} ${VH}`}
        preserveAspectRatio="xMidYMid slice"
        style={{ zIndex: 0 }}
      >
        {LINES.map((l, i) => (
          <path
            key={`l-${i}`}
            d={l.d}
            stroke={l.highlight ? "#F4B557" : "#E8A33D"}
            strokeWidth={l.sw}
            fill="none"
            opacity={l.opacity}
            style={
              l.highlight
                ? { filter: "drop-shadow(0 0 6px rgba(232,163,61,0.45))" }
                : undefined
            }
          />
        ))}
        {DOTS.map((d, i) => (
          <circle
            key={`d-${i}`}
            cx={d.cx}
            cy={d.cy}
            r={d.r}
            fill="#E8A33D"
            opacity={d.opacity}
          />
        ))}
      </svg>

      {/* Vignette — keeps content readable at edges */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none select-none"
        style={{
          zIndex: 1,
          background:
            "radial-gradient(ellipse 100% 100% at 50% 50%, transparent 35%, rgba(0,0,0,0.55) 100%)",
        }}
      />
    </>
  );
}
