"use client";

import { useEffect, useRef } from "react";

// ─── Brand palette ────────────────────────────────────────────────────────────
const C = {
  gold:       "#E8A33D",
  goldSoft:   "#F4B557",
  teal:       "#3DB8BF",
  skyTop:     "#0A0A0B",
  skyMid:     "#0d071a",
  skyHorizon: "#1e0c35",
  ground:     "#07050a",
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Building = {
  x: number;
  w: number;
  top: number;          // canvas Y of rooftop
  h: number;            // pixel height from rooftop to horizon
  windows: Array<{ x: number; y: number; lit: boolean }>;
};

type Beam = {
  x:       number;
  startY:  number;      // building rooftop Y
  maxLen:  number;      // total beam travel distance (px)
  len:     number;      // current drawn length
  speed:   number;      // px/s grow speed
  color:   string;
  alpha:   number;
  phase:   "grow" | "hold" | "fade";
  holdT:   number;      // seconds to hold at max
  holdAcc: number;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
function hex(color: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return color + a;
}

// Deterministic pseudo-random seeded by index
function seeded(seed: number): number {
  const x = Math.sin(seed + 1) * 43758.5453123;
  return x - Math.floor(x);
}

// ─── Scene builders ───────────────────────────────────────────────────────────
function makeBuildings(W: number, H: number): Building[] {
  const horizon = H * 0.60;
  const buildings: Building[] = [];

  // Define a dense skyline: [xFraction, widthFraction, heightFraction]
  const defs: [number, number, number][] = [
    [0.00, 0.040, 0.28],
    [0.03, 0.025, 0.18],
    [0.05, 0.045, 0.36],
    [0.09, 0.030, 0.24],
    [0.12, 0.050, 0.32],
    [0.17, 0.030, 0.20],
    [0.19, 0.055, 0.42],
    [0.24, 0.035, 0.30],
    [0.27, 0.025, 0.22],
    [0.29, 0.065, 0.50],
    [0.35, 0.040, 0.38],
    [0.38, 0.050, 0.28],
    [0.42, 0.075, 0.56],
    [0.49, 0.040, 0.40],
    [0.52, 0.055, 0.32],
    [0.57, 0.045, 0.46],
    [0.61, 0.055, 0.30],
    [0.66, 0.060, 0.52],
    [0.72, 0.040, 0.36],
    [0.75, 0.045, 0.26],
    [0.79, 0.055, 0.42],
    [0.84, 0.040, 0.30],
    [0.87, 0.045, 0.22],
    [0.91, 0.040, 0.38],
    [0.94, 0.035, 0.28],
    [0.97, 0.030, 0.20],
  ];

  for (let i = 0; i < defs.length; i++) {
    const [xf, wf, hf] = defs[i];
    const x   = xf * W;
    const w   = wf * W;
    const h   = hf * (H - horizon);
    const top = horizon - h;

    // Window grid
    const winW  = 4;
    const winH  = 5;
    const gapX  = 3;
    const gapY  = 4;
    const cols  = Math.max(1, Math.floor((w - gapX) / (winW + gapX)));
    const rows  = Math.max(1, Math.floor((h - gapY) / (winH + gapY)));
    const padX  = (w - cols * (winW + gapX) + gapX) / 2;
    const padY  = 8;

    const windows: Building["windows"] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        windows.push({
          x:   x + padX + c * (winW + gapX),
          y:   top + padY + r * (winH + gapY),
          lit: seeded(i * 1000 + r * 100 + c) > 0.42,
        });
      }
    }

    buildings.push({ x, w, top, h, windows });
  }

  return buildings;
}

function spawnBeam(buildings: Building[], H: number): Beam {
  const b      = buildings[Math.floor(Math.random() * buildings.length)];
  const x      = b.x + b.w * (0.2 + Math.random() * 0.6);
  const maxLen = b.top * (0.55 + Math.random() * 0.40);   // reach into the sky
  const colors = [C.gold, C.gold, C.goldSoft, C.teal];
  return {
    x,
    startY:  b.top,
    maxLen,
    len:     0,
    speed:   220 + Math.random() * 260,
    color:   colors[Math.floor(Math.random() * colors.length)],
    alpha:   0,
    phase:   "grow",
    holdT:   0.18 + Math.random() * 0.25,
    holdAcc: 0,
  };
}

// ─── Draw passes ─────────────────────────────────────────────────────────────
function drawSky(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const horizon = H * 0.60;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0,    C.skyTop);
  sky.addColorStop(0.45, C.skyMid);
  sky.addColorStop(0.82, C.skyHorizon);
  sky.addColorStop(1,    "#2a0f42");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon);

  // Ground
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, horizon, W, H - horizon);

  // Horizon radial glow (gold)
  const hgGold = ctx.createRadialGradient(W * 0.5, horizon, 0, W * 0.5, horizon, W * 0.52);
  hgGold.addColorStop(0,   hex(C.gold, 0.13));
  hgGold.addColorStop(0.35, hex(C.gold, 0.04));
  hgGold.addColorStop(1,   hex(C.gold, 0));
  ctx.fillStyle = hgGold;
  ctx.fillRect(0, horizon * 0.72, W, horizon * 0.55);

  // Horizon radial glow (purple haze)
  const hgPurp = ctx.createRadialGradient(W * 0.5, horizon, 0, W * 0.5, horizon, W * 0.65);
  hgPurp.addColorStop(0,    "rgba(120,40,200,0.10)");
  hgPurp.addColorStop(0.5,  "rgba(80,20,140,0.05)");
  hgPurp.addColorStop(1,    "rgba(0,0,0,0)");
  ctx.fillStyle = hgPurp;
  ctx.fillRect(0, 0, W, H);
}

function drawStars(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const horizon = H * 0.60;
  ctx.save();
  for (let i = 0; i < 140; i++) {
    const sx      = seeded(i * 11 + 1) * W;
    const sy      = seeded(i * 13 + 2) * horizon * 0.88;
    const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.0009 * (1 + (i % 7) * 0.4) + i));
    const size    = (i % 5 === 0) ? 1.5 : 1;
    ctx.globalAlpha = twinkle * 0.55;
    ctx.fillStyle   = i % 9 === 0 ? C.teal : "#ffffff";
    ctx.fillRect(sx, sy, size, size);
  }
  ctx.restore();
}

function drawGrid(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const horizon  = H * 0.60;
  const vp       = { x: W * 0.5, y: horizon };

  ctx.save();

  // Horizontal lines (perspective scroll — animate toward viewer)
  const scrollFrac = ((t * 0.022) % 1);
  const numH       = 22;
  for (let i = 0; i <= numH; i++) {
    const raw  = (i / numH + scrollFrac) % 1;
    const perspT = raw * raw;                         // bunch near horizon
    const y      = horizon + perspT * (H - horizon);
    ctx.globalAlpha    = perspT * 0.28;
    ctx.strokeStyle    = hex(C.gold, 1);
    ctx.lineWidth      = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Vertical lines converging to vanishing point
  const numV  = 28;
  const halfW = W * 0.72;
  for (let i = 0; i <= numV; i++) {
    const frac   = i / numV;
    const groundX = vp.x + (frac - 0.5) * 2 * halfW;
    const edge   = Math.abs(frac - 0.5) * 2;        // 0 center, 1 edge
    ctx.globalAlpha = (1 - edge * 0.6) * 0.09;
    ctx.strokeStyle = hex(C.gold, 1);
    ctx.lineWidth   = 0.5;
    ctx.beginPath();
    ctx.moveTo(vp.x, vp.y);
    ctx.lineTo(groundX, H);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBuildings(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  const horizon = H * 0.60;

  for (const b of _buildings) {
    // Fill
    ctx.fillStyle = "#06040a";
    ctx.fillRect(b.x, b.top, b.w, b.h + 2);

    // Teal outline + glow
    ctx.save();
    ctx.shadowColor = C.teal;
    ctx.shadowBlur  = 10;
    ctx.strokeStyle = hex(C.teal, 0.75);
    ctx.lineWidth   = 1;
    ctx.strokeRect(b.x + 0.5, b.top + 0.5, b.w - 1, b.h - 1);
    ctx.restore();

    // Rooftop glow strip
    const rg = ctx.createLinearGradient(b.x, b.top - 8, b.x, b.top + 6);
    rg.addColorStop(0, "rgba(0,0,0,0)");
    rg.addColorStop(1, hex(C.teal, 0.28));
    ctx.fillStyle = rg;
    ctx.fillRect(b.x - 2, b.top - 8, b.w + 4, 14);

    // Windows
    for (const w of b.windows) {
      if (!w.lit) continue;
      // Slight flicker
      const flicker = 0.3 + 0.7 * (0.88 + 0.12 * Math.sin(t * 0.003 + w.x));
      ctx.globalAlpha = flicker * 0.55;
      ctx.fillStyle   = C.gold;
      ctx.fillRect(w.x, w.y, 4, 5);
      ctx.globalAlpha = 1;
    }
  }

  // Horizon fog strip blending buildings into ground
  const fog = ctx.createLinearGradient(0, horizon - 12, 0, horizon + 18);
  fog.addColorStop(0, "rgba(0,0,0,0)");
  fog.addColorStop(0.5, "rgba(10,4,18,0.55)");
  fog.addColorStop(1, C.ground);
  ctx.fillStyle = fog;
  ctx.fillRect(0, horizon - 12, W, 30);
}

function drawBeams(ctx: CanvasRenderingContext2D, beams: Beam[], dt: number) {
  for (const bm of beams) {
    // State machine
    if (bm.phase === "grow") {
      bm.len   += bm.speed * dt;
      bm.alpha  = Math.min(1, bm.len / (bm.maxLen * 0.08));
      if (bm.len >= bm.maxLen) { bm.len = bm.maxLen; bm.phase = "hold"; }
    } else if (bm.phase === "hold") {
      bm.holdAcc += dt;
      if (bm.holdAcc >= bm.holdT) bm.phase = "fade";
    } else {
      bm.alpha -= dt * 1.4;
    }

    if (bm.alpha <= 0) continue;

    const beamTop = bm.startY - bm.len;

    ctx.save();
    ctx.globalAlpha = bm.alpha;

    // Outer soft glow (wide, feathered)
    const glowW = 14;
    const glow  = ctx.createLinearGradient(bm.x - glowW, 0, bm.x + glowW, 0);
    glow.addColorStop(0,   "rgba(0,0,0,0)");
    glow.addColorStop(0.5, hex(bm.color, 0.22));
    glow.addColorStop(1,   "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(bm.x - glowW, beamTop, glowW * 2, bm.len);

    // Inner beam (tapers to a point at top)
    const beam = ctx.createLinearGradient(0, beamTop, 0, bm.startY);
    beam.addColorStop(0,    hex(bm.color, 0));
    beam.addColorStop(0.05, hex(bm.color, 0.6));
    beam.addColorStop(1,    hex(bm.color, 1));
    ctx.fillStyle = beam;
    ctx.fillRect(bm.x - 1.5, beamTop, 3, bm.len);

    // Bright core (1px, full white for punch)
    const core = ctx.createLinearGradient(0, beamTop, 0, bm.startY);
    core.addColorStop(0,   "rgba(255,255,255,0)");
    core.addColorStop(0.1, "rgba(255,255,255,0.55)");
    core.addColorStop(1,   "rgba(255,255,255,0.80)");
    ctx.fillStyle = core;
    ctx.fillRect(bm.x - 0.5, beamTop, 1, bm.len);

    ctx.restore();
  }

  // Prune dead beams
  for (let i = beams.length - 1; i >= 0; i--) {
    if (beams[i].alpha <= 0) beams.splice(i, 1);
  }
}

// ─── Module-level scene state (reset on each mount) ──────────────────────────
let _buildings: Building[] = [];

// ─── Component ───────────────────────────────────────────────────────────────
export function SynthwaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf      = 0;
    let lastT    = 0;
    let nextBeam = 0;
    const beams: Beam[] = [];

    // Even with reduced motion we still draw the static scene
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      // Use devicePixelRatio for sharpness
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width  = window.innerWidth  * dpr;
      canvas!.height = window.innerHeight * dpr;
      canvas!.style.width  = window.innerWidth  + "px";
      canvas!.style.height = window.innerHeight + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      _buildings = makeBuildings(window.innerWidth, window.innerHeight);
    }

    function drawStatic(t: number) {
      const W = window.innerWidth;
      const H = window.innerHeight;
      ctx!.clearRect(0, 0, W, H);
      drawSky(ctx!, W, H);
      drawStars(ctx!, W, H, t);
      drawGrid(ctx!, W, H, t);
      drawBuildings(ctx!, W, H, t);
    }

    function frame(t: number) {
      const dt = Math.min((t - lastT) / 1000, 0.05);
      lastT    = t;
      const W  = window.innerWidth;
      const H  = window.innerHeight;

      drawStatic(t);
      drawBeams(ctx!, beams, dt);

      if (t >= nextBeam && _buildings.length > 0) {
        const burst = Math.random() < 0.22 ? 2 : 1;
        for (let i = 0; i < burst; i++) beams.push(spawnBeam(_buildings, H));
        nextBeam = t + 350 + Math.random() * 700;
      }

      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);

    if (reduceMotion) {
      // Static scene only — no rAF loop
      drawStatic(0);
    } else {
      raf = requestAnimationFrame(frame);
    }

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
        style={{ zIndex: 0, opacity: 0.85 }}
      />
      {/* Vignette: subtle dark edges so content stays readable */}
      <div
        aria-hidden
        className="fixed inset-0 pointer-events-none select-none"
        style={{
          zIndex: 1,
          background:
            "radial-gradient(ellipse 95% 95% at 50% 50%, transparent 35%, rgba(10,10,11,0.45) 100%)",
        }}
      />
    </>
  );
}
