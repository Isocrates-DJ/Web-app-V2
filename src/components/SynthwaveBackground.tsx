"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three"; // type-only — no runtime bundle cost

// ─── Constants ────────────────────────────────────────────────────────────────
const CAM_SPEED   = 6;     // units/s forward
const CITY_DEPTH  = 260;   // total Z range of building pool
const TILE_DEPTH  = 200;   // road tile depth
const NUM_TILES   = 3;

const C = {
  CYAN:    0x00e5ff,
  MAG:     0xff00cc,
  BLUE:    0x3355ff,
  WHITE:   0xddeeff,
  BG:      0x02020f,
};
const PALETTE = [C.CYAN, C.CYAN, C.CYAN, C.MAG, C.MAG, C.BLUE];

// Seeded deterministic random
function rng(n: number): number {
  const x = Math.sin(n + 1) * 43758.5453123;
  return x - Math.floor(x);
}

// ─── Component ────────────────────────────────────────────────────────────────
export function SynthwaveBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposeScene: (() => void) | null = null;
    let raf = 0;

    async function init() {
      // ── Dynamic imports (keeps three.js out of SSR bundle) ───────────────
      const THREE = await import("three");
      const { EffectComposer } = await import(
        // @ts-ignore — three/examples not in tsconfig paths
        "three/examples/jsm/postprocessing/EffectComposer.js"
      );
      const { RenderPass } = await import(
        // @ts-ignore
        "three/examples/jsm/postprocessing/RenderPass.js"
      );
      const { UnrealBloomPass } = await import(
        // @ts-ignore
        "three/examples/jsm/postprocessing/UnrealBloomPass.js"
      );

      // ── Renderer ─────────────────────────────────────────────────────────
      const W = window.innerWidth, H = window.innerHeight;
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(W, H);
      renderer.setClearColor(C.BG, 1);
      Object.assign(renderer.domElement.style, {
        position: "fixed", top: "0", left: "0",
        width: "100%", height: "100%",
        zIndex: "0", pointerEvents: "none",
      });
      mount!.appendChild(renderer.domElement);

      // ── Scene & fog ───────────────────────────────────────────────────────
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(C.BG, 0.014);

      // ── Camera ────────────────────────────────────────────────────────────
      const camera = new THREE.PerspectiveCamera(62, W / H, 0.1, 600);
      camera.position.set(0, 5, 5);
      camera.rotation.x = -0.13;

      // ── Bloom composer ────────────────────────────────────────────────────
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new UnrealBloomPass(new THREE.Vector2(W, H), 0.9, 0.4, 0.10)
      );

      // ── Material helper ───────────────────────────────────────────────────
      function lineMat(color: number, opacity = 1.0): THREE.LineBasicMaterial {
        return new THREE.LineBasicMaterial({
          color,
          transparent: opacity < 1,
          opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
      }

      // ── Stars ─────────────────────────────────────────────────────────────
      {
        const count = 600;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          pos[i * 3 + 0] = (rng(i * 3 + 0) - 0.5) * 500;
          pos[i * 3 + 1] = rng(i * 3 + 1) * 90 + 10;
          pos[i * 3 + 2] = -rng(i * 3 + 2) * 600;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        scene.add(
          new THREE.Points(
            geo,
            new THREE.PointsMaterial({
              color: C.WHITE, size: 0.18,
              blending: THREE.AdditiveBlending, depthWrite: false,
            })
          )
        );
      }

      // ── Road (3 tiling segments for infinite scroll) ──────────────────────
      function makeRoadTile(): THREE.LineSegments {
        const RW = 14, NX = 7, NZ = 28;
        const v: number[] = [];
        // Horizontal lines (perpendicular to travel — create "rushing toward you" effect)
        for (let i = 0; i <= NZ; i++) {
          const z = -(i / NZ) * TILE_DEPTH;
          v.push(-RW / 2, 0, z,  RW / 2, 0, z);
        }
        // Lane lines (parallel to travel — converge to vanishing point)
        for (let i = 0; i <= NX; i++) {
          const x = -RW / 2 + i * (RW / NX);
          v.push(x, 0, 0,  x, 0, -TILE_DEPTH);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        return new THREE.LineSegments(geo, lineMat(C.CYAN, 0.22));
      }

      const roadTiles: THREE.LineSegments[] = [];
      for (let t = 0; t < NUM_TILES; t++) {
        const tile = makeRoadTile();
        tile.position.z = -t * TILE_DEPTH;
        scene.add(tile);
        roadTiles.push(tile);
      }

      // ── Building factories ────────────────────────────────────────────────
      function boxBuilding(w: number, d: number, h: number, color: number): THREE.LineSegments {
        const v: number[] = [];
        const [hw, hd] = [w / 2, d / 2];

        // Vertical edges
        for (const [x, z] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as [number,number][]) {
          v.push(x, 0, z,  x, h, z);
        }
        // Horizontal rings (structural + detail)
        const yLevels = [0, h];
        for (let i = 1; i <= 7; i++) yLevels.push((i / 8) * h);
        for (const y of yLevels) {
          v.push(-hw, y, -hd,  hw, y, -hd);
          v.push( hw, y, -hd,  hw, y,  hd);
          v.push( hw, y,  hd, -hw, y,  hd);
          v.push(-hw, y,  hd, -hw, y, -hd);
        }
        // Window grid — front and back faces
        const cols = Math.max(1, Math.round(w / 0.9));
        const rows = Math.max(2, Math.round(h / 1.5));
        for (const fz of [hd, -hd]) {
          for (let c = 1; c < cols; c++) {
            const wx = -hw + c * (w / cols);
            v.push(wx, 0.2, fz,  wx, h - 0.2, fz);
          }
          for (let r = 1; r < rows; r++) {
            const wy = r * (h / rows);
            v.push(-hw + 0.1, wy, fz,  hw - 0.1, wy, fz);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        return new THREE.LineSegments(geo, lineMat(color));
      }

      function cylBuilding(r: number, h: number, color: number): THREE.LineSegments {
        const v: number[] = [], S = 12;
        const yLevels = [0, h * 0.2, h * 0.4, h * 0.6, h * 0.8, h];
        for (const y of yLevels) {
          for (let i = 0; i < S; i++) {
            const a0 = (i / S) * Math.PI * 2;
            const a1 = ((i + 1) / S) * Math.PI * 2;
            v.push(Math.cos(a0)*r, y, Math.sin(a0)*r,  Math.cos(a1)*r, y, Math.sin(a1)*r);
          }
        }
        for (let i = 0; i < S; i++) {
          const a = (i / S) * Math.PI * 2;
          v.push(Math.cos(a)*r, 0, Math.sin(a)*r,  Math.cos(a)*r, h, Math.sin(a)*r);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        return new THREE.LineSegments(geo, lineMat(color));
      }

      function taperedBuilding(wBase: number, wTop: number, h: number, color: number): THREE.LineSegments {
        const v: number[] = [];
        const corners: [number, number][] = [[-1,-1],[1,-1],[1,1],[-1,1]];
        const yLevels = [0, h * 0.25, h * 0.5, h * 0.75, h];
        for (const y of yLevels) {
          const w = wBase + (wTop - wBase) * (y / h);
          for (let i = 0; i < 4; i++) {
            const [cx0, cz0] = corners[i];
            const [cx1, cz1] = corners[(i + 1) % 4];
            v.push(cx0*(w/2), y, cz0*(w/2),  cx1*(w/2), y, cz1*(w/2));
          }
        }
        for (const [cx, cz] of corners) {
          v.push(cx*(wBase/2), 0, cz*(wBase/2),  cx*(wTop/2), h, cz*(wTop/2));
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        return new THREE.LineSegments(geo, lineMat(color));
      }

      // ── City layout ───────────────────────────────────────────────────────
      // X columns: buildings line both sides of the road
      const X_SLOTS = [-8, -11.5, -15, -19,  8, 11.5, 15, 19];
      const buildings: THREE.LineSegments[] = [];

      for (let i = 0; i < 56; i++) {
        const xBase = X_SLOTS[i % X_SLOTS.length];
        const z     = -(rng(i * 7) * CITY_DEPTH + 8);
        const h     = 6 + rng(i * 11) * 26;
        const w     = 2 + rng(i * 13) * 4.5;
        const color = PALETTE[Math.floor(rng(i * 17) * PALETTE.length)];
        const kind  = rng(i * 19) < 0.45 ? 0 : rng(i * 19) < 0.75 ? 1 : 2;

        let mesh: THREE.LineSegments;
        if (kind === 1) {
          mesh = cylBuilding(w * 0.45, h, color);
        } else if (kind === 2) {
          mesh = taperedBuilding(w, w * 0.3, h, color);
        } else {
          mesh = boxBuilding(w, w * 0.75, h, color);
        }
        mesh.position.set(xBase + (rng(i * 23) - 0.5) * 2.5, 0, z);
        scene.add(mesh);
        buildings.push(mesh);
      }

      // ── Light streaks (rush toward camera along road surface) ─────────────
      interface Streak { mesh: THREE.LineSegments; speed: number; }
      const streaks: Streak[] = [];

      for (let i = 0; i < 16; i++) {
        const len   = 6 + rng(i * 31) * 14;
        const x     = (rng(i * 37) - 0.5) * 12;
        const y     = 0.04 + rng(i * 53) * 0.35;
        const color = rng(i * 41) > 0.45 ? C.CYAN : C.MAG;
        const speed = 24 + rng(i * 43) * 32;
        const alpha = 0.55 + rng(i * 47) * 0.45;

        const v = [0, 0, 0,  0, 0, -len];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        const mesh = new THREE.LineSegments(geo, lineMat(color, alpha));
        mesh.position.set(x, y, -(rng(i * 59) * CITY_DEPTH));
        scene.add(mesh);
        streaks.push({ mesh, speed });
      }

      // ── Resize handler ────────────────────────────────────────────────────
      function onResize() {
        const W = window.innerWidth, H = window.innerHeight;
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
        renderer.setSize(W, H);
        composer.setSize(W, H);
      }
      window.addEventListener("resize", onResize);

      // ── Animation loop ────────────────────────────────────────────────────
      let lastT = 0;

      function frame(t: number) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min((t - lastT) / 1000, 0.05);
        lastT = t;

        // Advance camera
        camera.position.z -= CAM_SPEED * dt;

        // Recycle road tiles — when a tile's far end is behind camera, push it forward
        for (const tile of roadTiles) {
          if (tile.position.z > camera.position.z + TILE_DEPTH) {
            tile.position.z -= NUM_TILES * TILE_DEPTH;
          }
        }

        // Recycle buildings
        for (const b of buildings) {
          if (b.position.z > camera.position.z + 12) {
            b.position.z -= CITY_DEPTH;
          }
        }

        // Recycle streaks (faster than camera → recycle when they fly past)
        for (const s of streaks) {
          s.mesh.position.z -= s.speed * dt;
          if (s.mesh.position.z > camera.position.z + 10) {
            s.mesh.position.z = camera.position.z - CITY_DEPTH;
          }
        }

        composer.render();
      }

      // First frame (static if reduced motion)
      composer.render();
      if (!reduceMotion) raf = requestAnimationFrame(frame);

      // ── Cleanup ───────────────────────────────────────────────────────────
      disposeScene = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        scene.clear();
        renderer.dispose();
        if (mount?.contains(renderer.domElement)) {
          mount.removeChild(renderer.domElement);
        }
      };
    }

    init().catch(console.error);
    return () => disposeScene?.();
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden
      className="fixed inset-0 pointer-events-none select-none"
      style={{ zIndex: 0 }}
    />
  );
}
