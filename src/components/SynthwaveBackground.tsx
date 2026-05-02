"use client";

import { useEffect, useRef } from "react";

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  gold:       "#E8A33D",
  goldSoft:   "#F4B557",
  teal:       "#3DB8BF",
  skyTop:     "#07051a",
  skyMid:     "#0d0826",
  skyHorizon: "#1c0b38",
  ground:     "#04020c",
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Building = {
  x: number;
  w: number;
  top: number;
  h: number;
  windows: Array<{ x: number; y: number; lit: boolean }>;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function hex(color: string, alpha: number): string {
  return (
    color +
    Math.round(Math.max(0, Math.min(1, alpha)) * 255)
      .toString(16)
      .padStart(2, "0")
  );
}

function seeded(n: number): number {
  const x = Math.sin(n + 1) * 43758.5453123;
  return x - Math.floor(x);
}

// ─── Scene builders ───────────────────────────────────────────────────────────
function makeBuildings(W: number, H: number): Building[] {
  const horizon = H * 0.60;
  const defs: [number, number, number][] = [
    [0.00, 0.040, 0.28], [0.03, 0.025, 0.18], [0.05, 0.045, 0.36],
    [0.09, 0.030, 0.24], [0.12, 0.050, 0.32], [0.17, 0.030, 0.20],
    [0.19, 0.055, 0.42], [0.24, 0.035, 0.30], [0.27, 0.025, 0.22],
    [0.29, 0.065, 0.50], [0.35, 0.040, 0.38], [0.38, 0.050, 0.28],
    [0.42, 0.075, 0.56], [0.49, 0.040, 0.40], [0.52, 0.055, 0.32],
    [0.57, 0.045, 0.46], [0.61, 0.055, 0.30], [0.66, 0.060, 0.52],
    [0.72, 0.040, 0.36], [0.75, 0.045, 0.26], [0.79, 0.055, 0.42],
    [0.84, 0.040, 0.30], [0.87, 0.045, 0.22], [0.91, 0.040, 0.38],
    [0.94, 0.035, 0.28], [0.97, 0.030, 0.20],
  ];

  return defs.map(([xf, wf, hf], i) => {
    const x   = xf * W;
    const w   = wf * W;
    const h   = hf * (H - horizon);
    const top = horizon - h;

    const winW = 4, winH = 5, gapX = 3, gapY = 4;
    const cols = Math.max(1, Math.floor((w - gapX) / (winW + gapX)));
    const rows = Math.max(1, Math.floor((h - gapY) / (winH + gapY)));
    const padX = (w - cols * (winW + gapX) + gapX) / 2;

    const windows: Building["windows"] = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        windows.push({
          x: x + padX + c * (winW + gapX),
          y: top + 8 + r * (winH + gapY),
          lit: seeded(i * 1000 + r * 100 + c) > 0.42,
        });

    return { x, w, top, h, windows };
  });
}

// ─── Terrain profile ──────────────────────────────────────────────────────────
// Produces a smoothed height map (canvas y values) with one entry per sample.
// Lower y = taller terrain (buildings stick up into the sky).
const SAMPLES = 200;

function buildTerrain(W: number, H: number, buildings: Building[]): Float32Array {
  const horizon = H * 0.60;
  const raw = new Float32Array(SAMPLES + 1).fill(horizon);

  for (const b of buildings) {
    const s0 = Math.max(0, Math.floor((b.x / W) * SAMPLES));
    const s1 = Math.min(SAMPLES, Math.ceil(((b.x + b.w) / W) * SAMPLES));
    for (let i = s0; i <= s1; i++) raw[i] = Math.min(raw[i], b.top);
  }

  // Gaussian smooth so lines curve gently over buildings (not sharp corners)
  const smooth = new Float32Array(raw.length);
  const sigma = 5, r = 14;
  for (let i = 0; i < raw.length; i++) {
    let sum = 0, wt = 0;
    for (let k = -r; k <= r; k++) {
      const j = Math.max(0, Math.min(raw.length - 1, i + k));
      const w = Math.exp(-0.5 * (k / sigma) ** 2);
      sum += raw[j] * w;
      wt  += w;
    }
    smooth[i] = sum / wt;
  }
  return smooth;
}

// ─── Module-level scene state ─────────────────────────────────────────────────
let _buildings: Building[]     = [];
let _terrain:   Float32Array   = new Float32Array(0);

// ─── Draw passes ─────────────────────────────────────────────────────────────
function drawSky(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const hz = H * 0.60;

  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0,    C.skyTop);
  sky.addColorStop(0.40, C.skyMid);
  sky.addColorStop(0.82, C.skyHorizon);
  sky.addColorStop(1,    "#260e48");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, hz);

  ctx.fillStyle = C.ground;
  ctx.fillRect(0, hz, W, H - hz);

  // Warm horizon glow
  const hg = ctx.createRadialGradient(W * 0.5, hz, 0, W * 0.5, hz, W * 0.55);
  hg.addColorStop(0,   hex(C.gold, 0.13));
  hg.addColorStop(0.4, hex(C.gold, 0.03));
  hg.addColorStop(1,   "rgba(0,0,0,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, hz * 0.7, W, hz * 0.6);
}

function drawStars(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const hz = H * 0.60;
  ctx.save();
  for (let i = 0; i < 130; i++) {
    const sx      = seeded(i * 11 + 1) * W;
    const sy      = seeded(i * 13 + 2) * hz * 0.88;
    const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.0009 * (1 + (i % 7) * 0.4) + i));
    const size    = i % 5 === 0 ? 1.5 : 1;
    ctx.globalAlpha = twinkle * 0.62;
    ctx.fillStyle   = i % 9 === 0 ? C.teal : "#ffffff";
    ctx.fillRect(sx, sy, size, size);
  }
  ctx.restore();
}

function drawBuildings(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const hz = H * 0.60;

  for (const b of _buildings) {
    ctx.fillStyle = "#05030b";
    ctx.fillRect(b.x, b.top, b.w, b.h + 2);

    ctx.save();
    ctx.shadowColor = C.teal;
    ctx.shadowBlur  = 8;
    ctx.strokeStyle = hex(C.teal, 0.65);
    ctx.lineWidth   = 1;
    ctx.strokeRect(b.x + 0.5, b.top + 0.5, b.w - 1, b.h - 1);
    ctx.restore();

    for (const w of b.windows) {
      if (!w.lit) continue;
      const flicker   = 0.88 + 0.12 * Math.sin(t * 0.003 + w.x);
      ctx.globalAlpha = flicker * 0.5;
      ctx.fillStyle   = C.gold;
      ctx.fillRect(w.x, w.y, 4, 5);
    }
    ctx.globalAlpha = 1;
  }

  // Horizon fog
  const fog = ctx.createLinearGradient(0, hz - 8, 0, hz + 22);
  fog.addColorStop(0,   "rgba(0,0,0,0)");
  fog.addColorStop(0.5, "rgba(6,2,14,0.65)");
  fog.addColorStop(1,   C.ground);
  ctx.fillStyle = fog;
  ctx.fillRect(0, hz - 8, W, 30);
}

// ─── Contour / flow lines ─────────────────────────────────────────────────────
// Lines sweep slowly upward over the city profile (ELVQ-style topographic effect).
// Lines below the terrain surface are pushed up to it, creating bunching at
// building rooftops — exactly like contour lines bunching on steep terrain.
const NUM_LINES  = 70;
const DRIFT_PX_S = 7; // upward drift speed (px/s)

function drawContourLines(
  ctx: CanvasRenderingContext2D,
  W:   number,
  H:   number,
  t:   number,
) {
  if (_terrain.length === 0) return;

  const hz      = H * 0.60;
  const spacing = H / NUM_LINES;

  // t is in ms; drift in px wraps at one line-spacing for seamless looping
  const drift = (t * 0.001 * DRIFT_PX_S) % spacing;

  ctx.save();

  for (let li = -1; li <= NUM_LINES + 1; li++) {
    const baseY = li * spacing - drift;

    // Skip lines far outside the canvas
    if (baseY < -spacing * 2 || baseY > H + spacing) continue;

    // Edge-fade: lines soften 2 spacings from top and 3 from bottom
    const topFade = Math.max(0, Math.min(1, (baseY + spacing * 2) / (spacing * 2)));
    const botFade = Math.max(0, Math.min(1, (H + spacing * 3 - baseY) / (spacing * 3)));
    const edgeFade = Math.min(topFade, botFade);
    if (edgeFade < 0.04) continue;

    // Horizon boost: lines near the city roofline are most prominent
    const distFromHz   = Math.abs(baseY - hz) / H;
    const horizonBoost = Math.max(0, 1 - distFromHz * 2.8);

    // Brightness classification — repeating every 7 lines
    // Use continuous position so brightness follows the drifting line smoothly
    const cyclePos = (((baseY + drift) / spacing) % 7 + 7) % 7;
    const isHilite = cyclePos < 0.5;
    const isBright  = cyclePos < 1.4;

    const baseAlpha = isHilite ? 0.70 : isBright ? 0.38 : 0.13;
    const alpha = baseAlpha * (0.45 + 0.55 * horizonBoost) * edgeFade;
    if (alpha < 0.03) continue;

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = isHilite ? C.goldSoft : C.gold;
    ctx.lineWidth   = isHilite ? 1.5 : isBright ? 0.9 : 0.5;
    ctx.shadowBlur  = isHilite ? 10 : isBright ? 2 : 0;
    ctx.shadowColor = C.gold;

    // Compute y-values along the line (terrain-clamped + gentle undulation)
    const ys = new Float32Array(SAMPLES + 1);
    for (let si = 0; si <= SAMPLES; si++) {
      const terrY     = _terrain[si];
      const contourY  = Math.min(baseY, terrY);
      // Subtle organic wave — amplitude scales down near terrain (less wiggle when bunched)
      const clearance = Math.max(0, terrY - baseY);   // 0 = on terrain, positive = above
      const waveAmp   = Math.min(2, clearance * 0.04);
      const wave      = waveAmp * Math.sin(si * 0.07 + t * 0.0005 + li * 0.6);
      ys[si] = contourY + wave;
    }

    // Draw smooth curve using midpoint-bezier technique
    ctx.beginPath();
    ctx.moveTo(0, ys[0]);
    for (let si = 0; si < SAMPLES; si++) {
      const x0 = (si       / SAMPLES) * W;
      const x1 = ((si + 1) / SAMPLES) * W;
      const mx = (x0 + x1) / 2;
      const my = (ys[si] + ys[si + 1]) / 2;
      ctx.quadraticCurveTo(x0, ys[si], mx, my);
    }
    ctx.lineTo(W, ys[SAMPLES]);
    ctx.stroke();
  }

  ctx.restore();
}

// ─── Component ───────────────────────────────────────────────────────────────
export function SynthwaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width        = window.innerWidth  * dpr;
      canvas!.height       = window.innerHeight * dpr;
      canvas!.style.width  = window.innerWidth  + "px";
      canvas!.style.height = window.innerHeight + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      _buildings = makeBuildings(window.innerWidth, window.innerHeight);
      _terrain   = buildTerrain(window.innerWidth, window.innerHeight, _buildings);
    }

    function drawAll(t: number) {
      const W = window.innerWidth;
      const H = window.innerHeight;
      ctx!.clearRect(0, 0, W, H);
      drawSky(ctx!, W, H);
      drawStars(ctx!, W, H, t);
      drawContourLines(ctx!, W, H, t);
      drawBuildings(ctx!, W, H, t);
    }

    function frame(t: number) {
      drawAll(t);
      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    drawAll(0); // always draw static scene immediately

    if (!reduceMotion) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="fixed inset-0 pointer-events-none select-none"
        style={{ zIndex: 0, opacity: 0.92 }}
      />
      {/* Subtle dark vignette at edges */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none select-none"
        style={{
          zIndex: 1,
          background:
            "radial-gradient(ellipse 96% 96% at 50% 50%, transparent 38%, rgba(7,5,26,0.52) 100%)",
        }}
      />
    </>
  );
}
