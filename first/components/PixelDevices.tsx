"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

type RGB = [number, number, number];
type Target = { x: number; y: number; c: RGB; glow: boolean };
type Particle = {
  /** 0 = scattered, 1 = phone, 2 = laptop */
  at: [Target, Target, Target];
  delay: number;
  arc: number;
};

export interface PixelDevicesProps {
  className?: string;
  /** Largest size of one pixel, in CSS px. 4 matches the wordmark. */
  pixelSize?: number;
  /** Seconds each device stays on screen. */
  hold?: number;
  /** Seconds one change takes. */
  duration?: number;
  /** true: phone <-> laptop forever. false: stop on the laptop. */
  loop?: boolean;
  /** Show the slim base under the laptop screen. */
  showBase?: boolean;
  accent?: RGB;
}

const COLS = 148;
const ROWS = 100;
const SPREAD = 0.9; // how far apart the pixels start moving
const INK = 220;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const gray = (v: number): RGB => [v, v, v];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = gsap.parseEase("power3.inOut");

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function inRoundRect(
  px: number, py: number,
  x: number, y: number, w: number, h: number, r: number,
) {
  if (px < x || py < y || px >= x + w || py >= y + h) return false;
  const cx = px + 0.5, cy = py + 0.5;
  const dx = Math.max(x + r - cx, cx - (x + w - r), 0);
  const dy = Math.max(y + r - cy, cy - (y + h - r), 0);
  return dx * dx + dy * dy <= r * r;
}

/** A tiny pixel canvas: later paint replaces earlier paint in the same cell. */
function sprite() {
  const cells = new Map<number, Target>();
  const set = (x: number, y: number, v: number, glow = false) =>
    cells.set(y * COLS + x, { x, y, c: gray(v), glow });
  const rect = (x: number, y: number, w: number, h: number, v: number) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v);
  };
  /** Outlined shell with a dithered glow rising from the bottom of the screen. */
  const shell = (x: number, y: number, w: number, h: number, r: number) => {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (!inRoundRect(i, j, x, y, w, h, r)) continue;
        if (!inRoundRect(i, j, x + 2, y + 2, w - 4, h - 4, r - 2)) {
          set(i, j, INK);
        } else if (inRoundRect(i, j, x + 4, y + 4, w - 8, h - 8, Math.max(r - 4, 1))) {
          const rise = clamp(((j - y) / h - 0.5) / 0.5);
          const level = rise * rise * 0.75;
          if (level > (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16) set(i, j, 105, true);
        }
      }
    }
  };
  return { set, rect, shell, list: () => [...cells.values()] };
}

function phone() {
  const s = sprite();
  const x = 51, y = 3;
  s.shell(x, y, 46, 94, 8);
  s.rect(x + 20, y + 6, 6, 2, 150); // speaker
  s.rect(x - 1, y + 22, 1, 9, 150); // side buttons
  s.rect(x + 46, y + 26, 1, 13, 150);
  // </>
  const cx = x + 23, cy = y + 40;
  for (let i = -6; i <= 6; i++) {
    const a = Math.abs(i);
    s.rect(cx - 14 + a, cy + i, 3, 1, INK);
    s.rect(cx + 11 - a, cy + i, 3, 1, INK);
  }
  for (let i = -8; i <= 8; i++) s.rect(cx - 1 - Math.round(i / 3), cy + i, 3, 1, INK);
  return { cells: s.list(), cursor: { x: cx - 1, y: cy + 14 } };
}

function laptop(showBase: boolean) {
  const s = sprite();
  const x = 12, y = 6;
  s.shell(x, y, 124, 80, 5);
  s.rect(x + 61, y + 4, 2, 1, 150); // camera
  // lines of code: [indent, ...segment widths]
  const code = [[0, 12, 22], [6, 16, 8, 20], [6, 9, 28], [12, 24, 12], [6, 14]];
  code.forEach(([indent, ...parts], row) => {
    let px = x + 13 + indent;
    parts.forEach((w, i) => {
      s.rect(px, y + 14 + row * 7, w, 3, i === 0 ? INK : 110);
      px += w + 4;
    });
  });
  if (showBase) {
    s.rect(2, 88, 144, 3, INK);
    s.rect(4, 91, 140, 1, 150);
    for (let i = 65; i < 83; i++) s.set(i, 88, 70); // finger notch
  }
  return { cells: s.list(), cursor: { x: x + 13, y: y + 14 + 35 } };
}

function buildParticles(showBase: boolean, accent: RGB): Particle[] {
  const rnd = seeded(77);
  const a = phone();
  const b = laptop(showBase);
  // Sorting both shapes left to right makes the phone unfold sideways.
  const sort = (list: Target[]) =>
    list
      .map((t) => ({ t, k: t.x + rnd() * 14 }))
      .sort((p, q) => p.k - q.k)
      .map((p) => p.t);
  const A = sort(a.cells);
  const B = sort(b.cells);
  const n = Math.max(A.length, B.length);

  const make = (p: Target, l: Target): Particle => ({
    at: [
      { x: rnd() * COLS, y: ROWS * (0.35 + rnd() * 0.65), c: p.c, glow: false },
      p,
      l,
    ],
    delay: clamp((Math.abs(l.x - COLS / 2) / (COLS / 2)) * 0.45 + rnd() * 0.55),
    arc: (rnd() - 0.5) * 26,
  });

  const out: Particle[] = [];
  for (let i = 0; i < n; i++) {
    out.push(make(A[Math.floor((i * A.length) / n)], B[Math.floor((i * B.length) / n)]));
  }
  // The green cursor travels from one device to the other.
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      const p = make(
        { x: a.cursor.x + i, y: a.cursor.y + j, c: accent, glow: false },
        { x: b.cursor.x + i, y: b.cursor.y + j, c: accent, glow: false },
      );
      p.delay = 0.5;
      p.arc = -10;
      out.push(p);
    }
  }
  return out;
}

export default function PixelDevices({
  className,
  pixelSize = 4,
  hold = 2.2,
  duration = 1.9,
  loop = true,
  showBase = true,
  accent = [74, 222, 128],
}: PixelDevicesProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ar, ag, ab] = accent;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const particles = buildParticles(showBase, [ar, ag, ab]);
    const cursorFrom = particles.length - 9;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { s: reduced ? 2 : 0 };
    let cell = 1;

    const draw = () => {
      const time = reduced ? 0 : gsap.ticker.time;
      const seg = state.s >= 1 ? 1 : 0;
      const t = state.s - seg;
      const settled = state.s === 1 || state.s === 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const isCursor = i >= cursorFrom;
        if (isCursor && settled && !reduced && time % 1 > 0.55) continue; // blink

        const p = particles[i];
        const from = p.at[seg];
        const to = p.at[seg + 1];
        const raw = clamp(t * (1 + SPREAD) - p.delay * SPREAD);
        const k = ease(raw);
        const bend = Math.sin(Math.PI * k) * p.arc;
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len = Math.hypot(dx, dy) || 1;
        const x = lerp(from.x, to.x, k) - (dy / len) * bend;
        const y = lerp(from.y, to.y, k) + (dx / len) * bend;

        // A slow wave runs through the dithered glow.
        const glow = lerp(from.glow ? 1 : 0, to.glow ? 1 : 0, k);
        const m = 1 - glow * (0.28 - 0.28 * Math.sin(time * 1.6 - x * 0.07 + y * 0.05));
        const r = lerp(from.c[0], to.c[0], k) * m;
        const g = lerp(from.c[1], to.c[1], k) * m;
        const b = lerp(from.c[2], to.c[2], k) * m;

        ctx.globalAlpha = seg === 0 ? clamp(raw * 3) : 1;
        ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        ctx.fillRect(Math.round(x * cell), Math.round(y * cell), cell, cell);
      }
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

    const tl = gsap
      .timeline({ paused: true })
      .to(state, { s: 1, duration, ease: "none", delay: 0.2 });
    if (loop) {
      tl.add(
        gsap
          .timeline({ repeat: -1 })
          .to(state, { s: 2, duration, ease: "none", delay: hold })
          .to(state, { s: 1, duration, ease: "none", delay: hold }),
      );
    } else {
      tl.to(state, { s: 2, duration, ease: "none", delay: hold });
    }

    // Only run while the hero is visible.
    const io = new IntersectionObserver(([entry]) => {
      gsap.ticker.remove(draw);
      if (entry.isIntersecting) {
        gsap.ticker.add(draw);
        tl.play();
      } else {
        tl.pause();
      }
    });
    io.observe(wrap);

    return () => {
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(draw);
      tl.kill();
    };
  }, [pixelSize, hold, duration, loop, showBase, ar, ag, ab]);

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