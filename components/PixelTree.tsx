"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

type RGB = [number, number, number];

export interface PixelTreeProps {
  className?: string;
  /** "pull": the tree bends towards the cursor. "push": wind blows it away. */
  mode?: "pull" | "push";
  /** How close to the tree the cursor must be, in CSS px, to have an effect. */
  range?: number;
  /** Overall force. 1 is normal, 2 is double. */
  strength?: number;
  /** Largest size of one pixel, in CSS px. 4 matches the wordmark. */
  pixelSize?: number;
  color?: RGB;
  accent?: RGB;
}

const COLS = 186;
const ROWS = 160;
const GROUND = 116; // the tree stands on this row
const TRUNK_X = 88; // the middle of the tree
const LEAN = 20; // furthest the top bends, in cells
const REACH = 30; // radius around the cursor that is pulled, in cells
const LEAVES = 30;
const CALM_LEAVES = 9; // leaves that fall when nobody touches the tree
const DEFAULT_COLOR: RGB = [220, 220, 220];
const DEFAULT_ACCENT: RGB = [74, 222, 128];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = gsap.parseEase("power3.out");

// 186 x 160 cells, one bit each.
const TREE_BITS =
  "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/QAAAAAAAAAAAAAAAAAAAAAAAAACqgL/oAAAAAAAAAAAAAAAAAAAAAAAAAABXf9QAAAAAAAAAAAAAAAAAAAAAAAAAAi///qgAAAAAAAAAAAAAAAAAAAAAAAAAAV/9QAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+gAAAAAAAAAAAAAAAAAAAAAAAAAAABfVAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+gAAAAAAAAAAAAAAAAAAAAAAAAAAAAXUAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/6IAAAAAAAAAAAAAAAAAAAAAAAAAAAAVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfqoAAAAAAAAAAAAAAAAAAAAAAAAAAAAVEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKqqAAAAAAAAAAAAAAAAAAAAAAAAAAAAERAAAAAAAAAAAAAAAAAAAAAAAAAAAAACqqAAAAAAAAAAAAAAAAAAAAAAAAAAAABEVAAAAAAAAAAAAAAAAAAAAAAAAAAAACqqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAVVQAAAAAAAAAAAAAAAAAAAAAAAAAAAAu7oAAAAAAAAAAAAAAAAAAAAAAAAAAAAVVUAAAAAAAAAAAAAAAAAAAAAAAAAAAArqqAAAAAAAAAAAAAAAAAAAAAAAAAAAAVUQAAAAAAAAAAAAAAAAAAAAAAAAAAAAu6qgAAAAAAAAAAAAAAAAAAAAAAAAAAAVVFQAAAAAAAAAAAAAAAAAAAAAAAAAAAKqqoAAAAAAAAAAAAAAAAAAAAAAAAAAARUVUAAAAAAAAAAAAAAAAAAAAAAAAAAAKqv/gAAAAAAAAAAAAAAAAAAAAAAAAAAAVV1QAAAAAAAAAAAAAAAAAAAAAAAAAACq/+oAAAAAAAAAAAAAAAAAAAAAAAAAAAFVVQAAAAAAAAAAAAAAAAAAAAAAAAAAA///uAAAAAAAAAAAAAAAAAAAAAAAAAABXd1UAAAAAAAAAAAAAAAAAAAAAAAAAAj//+6IgAAAAAAAAAAAAAAAAAAAAAAAAB13VVAAAAAAAAAAAAAAAAAAAAAAAAoqr//7uioqKiqAAAAAAAAAAAAAAAAAAAAf3/1VQAAFVVQAAAAAAAAAAAAAAACIiJ/q/4voiqru74AAAAAAAAAAAAAAEAAAD1FfwVURVVVVAAAAAAAAAAAAAAH6qqKn+i/6L/////+gAAAAAAAAAAAAAFVVVVfUAfwFVVVVVUAAAAAAAAAAAAAAHu7+7+iIP4Cv7u7+yAAAAAAAAAAAAAAFVVVV8AAHwAFXVVVAAAAAAAAAAAAAAAH//7/6K/r6v7///+IgAAAAAAAAAAAAAF3VXVVdVVxVVVVdQAAAAAAAAAAAAAAAD//+7/7v66//7u/oiAAAAAAAAAAAAAABVVVVVVVVVVVVVVAAAAAAAAAAAAAAAAB7////////+6uqqiKAAAAAAAAAAAAAABRd3d3V1VVVVVVUAAAAAAAAAAAAAAAAAqv////6qqqqqqoAgAAAAAAAAAAAAAAAAFVVVVVVVVUVVQAAAAAAAAAAAAAAAAAKr////6q6qrq6ACIAAAAAAAAAAAAAAARFXd3d1VVVVVUAAAAAAAAAAAAAAAAAAKq////6qqqqqoAAAAAAAAAAAAAAAAAAEAV1VXVVVVVRAAAAAAAAAAAAAAAAAAACqv///iurqquCAgAAAAAAAAAAAAAAAABARd3cAVVVVUAAAAAAAAAAAAAAAAAAACqr//gACqqqoAAAAAAAAAAAAAAAAAAAAAEVUAAAFVVAAAAAAAAAAAAAAAAAAAAAqq/iICIqq6IiACAAAAAAAAAAAAAAAAAEREAAAABVUAAAAAAAAAAAAAAAAAAAAAKqoIAAAAKgAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAACqoiAiIAAgIAIAAAAAAAAAAAAAAAAAAEQAAAAAAAAAAAAAAAAAAAAAAAAAAAAACioAAAAAAAAAAAAAAAAAAAAAAAAAAABAECggAAwQBAAAgAAAAAAAAAAAAAAAAAAK4CoCIiMAIQAgAAAAAAAAAAAAAAAAAABQAIgAABAAAAAAAAAAAAAAAAAAAAAAAigFEAAAIEAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAEAAAAAAAAAAAAAAAAAAABAAIkIBAIAAAICIAAAAAAAAAAAAAAAAAAAQAAAEIAABAAAAAAAAAAAAAAAAAAAAAACoIAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAACiAAAAAAAAAAAAAAAAAAAAAAAACAgIAAgAiAAAAAAAAAAAAAAAAAAAAAAAEEQAIAAAAAAAAAAAAAAAAAAAAAAAAACgAAABAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAABACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEQAAAIAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

function readTree() {
  const bytes = atob(TREE_BITS);
  const cells: { x: number; y: number; delay: number }[] = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    if (!((bytes.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1)) continue;
    const y = Math.floor(i / COLS);
    cells.push({ x: i % COLS, y, delay: (1 - y / ROWS) * 0.85 + Math.random() * 0.15 });
  }
  return cells;
}

export default function PixelTree({
  className,
  mode = "pull",
  range = 50,
  strength = 1,
  pixelSize = 4,
  color = DEFAULT_COLOR,
  accent = DEFAULT_ACCENT,
}: PixelTreeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cr, cg, cb] = color;
  const accentCss = `rgb(${accent.join(",")})`;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cells = readTree();
    const canopy = cells.filter((c) => c.y < 74);
    const sign = mode === "pull" ? 1 : -1;

    const intro = { t: reduced ? 1 : 0 };
    const pointer = { x: 0, y: 0, active: false }; // in screen px
    const cursor = { x: TRUNK_X, y: 60 }; // smoothed, in cells
    let force = 0; // 0..1, how strongly the cursor acts now
    let charge = 0; // 0..1, builds up while the cursor stays near
    let lean = 0; // -1..1, a spring, so the tree swings back
    let leanSpeed = 0;
    let cell = 1; // device px per cell

    const spawn = (anywhere: boolean) => {
      const from = canopy[Math.floor(Math.random() * canopy.length)];
      return {
        x: from.x,
        y: from.y,
        vx: 0,
        vy: 0,
        age: anywhere ? Math.random() : 0,
        life: 5 + Math.random() * 5,
        phase: Math.random() * 6.28,
      };
    };
    const leaves = Array.from({ length: LEAVES }, () => spawn(true));
    const spark = { x: 42, y: 95 };

    /** Reads the cursor and works out how strongly it acts on the tree. */
    const updateForce = (dt: number) => {
      let target = 0;
      if (pointer.active) {
        const box = canvas.getBoundingClientRect();
        const px = ((pointer.x - box.left) / box.width) * COLS;
        const py = ((pointer.y - box.top) / box.height) * ROWS;
        const reach = (range / box.width) * COLS;
        const outside =
          px < -reach || py < -reach || px > COLS + reach || py > ROWS + reach;
        if (!outside) {
          let nearest = Infinity;
          for (const c of cells) {
            const d = (c.x - px) ** 2 + (c.y - py) ** 2;
            if (d < nearest) nearest = d;
          }
          const near = clamp(1 - Math.sqrt(nearest) / reach); // 0 at the edge, 1 on the tree
          if (near > 0) {
            // Snap on first contact, then follow smoothly.
            const follow = force < 0.02 ? 1 : 1 - Math.exp(-dt * 12);
            cursor.x += (px - cursor.x) * follow;
            cursor.y += (py - cursor.y) * follow;
          }
          charge = clamp(charge + (near > 0 ? near * dt * 0.8 : -dt * 1.5));
          target = near ** 1.4 * (0.55 + 0.45 * charge);
        }
      }
      if (target === 0) charge = clamp(charge - dt * 1.5);
      force += (target - force) * (1 - Math.exp(-dt * (target > force ? 5 : 3)));

      const side = clamp((cursor.x - TRUNK_X) / 45, -1, 1);
      const pull = (side * sign * force - lean) * 38 - leanSpeed * 5.5;
      leanSpeed += pull * dt;
      lean += leanSpeed * dt;
    };

    const draw = () => {
      const time = reduced ? 0 : gsap.ticker.time;
      // resize() draws before the ticker has a delta, and deltaRatio() is NaN until then.
      const ratio = gsap.ticker.deltaRatio(60);
      const dt = Math.min((Number.isFinite(ratio) && ratio > 0 ? ratio : 1) / 60, 0.05);
      if (!reduced) updateForce(dt);

      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const c of cells) {
        let x = c.x;
        let y = c.y;
        if (intro.t < 1) {
          const g = ease(clamp(intro.t * 1.8 - c.delay * 0.8));
          if (g <= 0) continue;
          ctx.globalAlpha = g;
          y += (1 - g) * 12;
        }

        // Whole rows bend together, more towards the top of the tree.
        const height = clamp((GROUND - c.y) / GROUND);
        const bend = height ** 1.6;
        const breeze = Math.sin(time * 1.1 - c.y * 0.018) + 0.4 * Math.sin(time * 2.3 - c.y * 0.03);
        const flutter = Math.sin(time * 7 - c.y * 0.09) * force * 0.7;
        x += bend * (breeze * 1.6 + flutter + lean * LEAN * strength);

        // Pixels around the cursor feel it most. The rock hardly moves.
        if (force > 0.003) {
          const dx = cursor.x - x;
          const dy = cursor.y - y;
          const d = Math.hypot(dx, dy);
          if (d < REACH && d > 0.01) {
            const fall = (1 - d / REACH) ** 2;
            const grip = c.y > GROUND - 6 ? 0.25 : 1;
            // Pull gathers pixels in; push parts them softly.
            const amount = sign > 0 ? d * Math.min(0.6 * strength, 0.9) : Math.min(4.5 * strength, 12);
            const move = amount * fall * force * grip * sign;
            x += (dx / d) * move;
            y += (dy / d) * move;
          }
        }

        const gust = Math.max(0, Math.sin(time * 1.3 - c.x * 0.045 + c.y * 0.02));
        const light = c.y < 78 && !reduced ? 1 - 0.28 * gust * gust * (1 - force) : 1;
        ctx.fillStyle = `rgb(${(cr * light) | 0},${(cg * light) | 0},${(cb * light) | 0})`;
        ctx.fillRect(Math.round(x * cell), Math.round(y * cell), cell, cell);
      }

      // Falling leaves. More of them come loose as the force grows.
      const shown = clamp(intro.t * 4 - 3);
      if (!reduced && shown > 0) {
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        leaves.forEach((leaf, i) => {
          leaf.age += dt / leaf.life;
          if (leaf.age >= 1) Object.assign(leaf, spawn(false));
          const dx = cursor.x - leaf.x;
          const dy = cursor.y - leaf.y;
          const d = Math.hypot(dx, dy) || 1;
          const tug = force * 60 * strength * sign * clamp(d / 12);
          leaf.vx += ((dx / d) * tug + (-4 + Math.sin(time * 1.6 + leaf.phase) * 5 - leaf.vx) * 1.6) * dt;
          leaf.vy += ((dy / d) * tug * 0.6 + (8 - leaf.vy) * 1.6) * dt;
          leaf.x += leaf.vx * dt;
          leaf.y += leaf.vy * dt;
          const visible = i < CALM_LEAVES ? 1 : clamp(force * 1.6);
          ctx.globalAlpha = shown * visible * Math.sin(Math.PI * clamp(leaf.age));
          ctx.fillRect(Math.round(leaf.x * cell), Math.round(leaf.y * cell), cell, cell);
        });
      }

      // The green pixel drifts, and is drawn to the cursor too.
      const homeX = 42 + Math.sin(time * 0.9) * 2.5 + (cursor.x - 42) * force * 0.35 * sign;
      const homeY = 95 + Math.sin(time * 1.4) * 2 + (cursor.y - 95) * force * 0.35 * sign;
      const glide = reduced ? 0 : 1 - Math.exp(-dt * 4);
      spark.x += (homeX - spark.x) * glide;
      spark.y += (homeY - spark.y) * glide;
      ctx.globalAlpha = shown;
      ctx.fillStyle = accentCss;
      ctx.fillRect(Math.round(spark.x * cell), Math.round(spark.y * cell), cell * 2, cell * 2);
    };

    // Whole device pixels per cell keep every edge crisp.
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = Math.min(wrap.clientWidth, COLS * pixelSize);
      cell = Math.max(1, Math.floor((width * dpr) / COLS + 0.01));
      canvas.width = COLS * cell;
      canvas.height = ROWS * cell;
      canvas.style.width = `${canvas.width / dpr}px`;
      canvas.style.height = `${canvas.height / dpr}px`;
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    if (reduced) return () => ro.disconnect();

    // Listen on the window, so the cursor counts before it reaches the canvas.
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") pointer.active = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);

    const grow = gsap.to(intro, { t: 1, duration: 2.4, ease: "none", delay: 0.2, paused: true });

    // Only run while the hero is visible.
    const io = new IntersectionObserver(([entry]) => {
      gsap.ticker.remove(draw);
      if (entry.isIntersecting) {
        gsap.ticker.add(draw);
        grow.play();
      } else {
        grow.pause();
      }
    });
    io.observe(wrap);

    return () => {
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(draw);
      grow.kill();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [mode, range, strength, pixelSize, cr, cg, cb, accentCss]);

  return (
    <div
      ref={wrapRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        maxWidth: COLS * pixelSize,
        aspectRatio: `${COLS} / ${ROWS}`,
      }}
    >
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, margin: "auto" }} />
    </div>
  );
}
