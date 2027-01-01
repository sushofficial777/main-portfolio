'use client';

import Link from 'next/link';
import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type ReactNode
} from 'react';

type Variant = 'default' | 'blue' | 'yellow' | 'pink';
type Tone = 'dark' | 'light';

const PALETTES: Record<Variant, Record<Tone, string[]>> = {
  default: { dark: ['#f8fafc', '#e2e8f0', '#94a3b8'], light: ['#18181b', '#52525b', '#a1a1aa'] },
  blue: { dark: ['#e0f2fe', '#7dd3fc', '#0ea5e9'], light: ['#0c4a6e', '#0369a1', '#0ea5e9'] },
  yellow: { dark: ['#fef08a', '#fde047', '#eab308'], light: ['#713f12', '#a16207', '#ca8a04'] },
  pink: { dark: ['#fecdd3', '#fda4af', '#e11d48'], light: ['#831843', '#be123c', '#e11d48'] }
};

interface PixelProps {
  children: ReactNode;
  variant?: Variant;
  theme?: Tone;
  colors?: string[];
  /** where the dust bursts from: the cursor entry point, or the button center */
  origin?: 'cursor' | 'center';
  /** how far dust settles outside the button, in px */
  spread?: number;
  /** distance between dots, in px */
  gap?: number;
  pixelSize?: number;
  /** higher = dust thins out faster with distance */
  falloff?: number;
  /** time for the dust to spread out, in ms */
  duration?: number;
  /** floating and twinkle speed, 0 turns it off */
  speed?: number;
  /** size of the area around the cursor that moves the dust, in px */
  reach?: number;
  /** how strongly the cursor moves the dust, 0 turns it off */
  force?: number;
  className?: string;
  wrapperClassName?: string;
}

type AsLink = PixelProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, keyof PixelProps | 'href'> & {
    href: ComponentPropsWithoutRef<typeof Link>['href'];
  };

type AsButton = PixelProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof PixelProps> & { href?: undefined };

export type PixelButtonProps = AsLink | AsButton;

interface Dust {
  tx: number; // resting point
  ty: number;
  x: number; // current point
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  phase: number;
  depth: number; // 0..1, near dots follow the cursor more
  delay: number; // seconds before it leaves the origin
  p: number; // visibility 0..1
}

const EDGE = 24; // extra canvas room so pushed dust is not cut off
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export default function PixelButton(props: PixelButtonProps) {
  const {
    children,
    variant = 'default',
    theme = 'dark',
    colors,
    origin = 'cursor',
    spread = 28,
    gap = 3,
    pixelSize = 1.3,
    falloff = 2,
    duration = 700,
    speed = 1,
    reach = 44,
    force = 1,
    className = '',
    wrapperClassName = '',
    ...rest
  } = props;

  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = colors?.length ? colors : PALETTES[variant][theme];
  const paletteKey = palette.join(',');
  const pad = spread + EDGE;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!host || !canvas || !ctx) return;

    const list = paletteKey.split(',');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const span = Math.max(200, duration) / 1000;
    const step = Math.max(2, gap);
    const area = Math.max(1, reach);

    // soft spring that pulls each dot to its resting point
    const omega = 5.5 / span;
    const stiffness = omega * omega;
    const damping = 1.4 * omega;

    let dust: Dust[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;
    let last = 0;
    let time = 0;
    let since = 0; // seconds since the burst started
    let active = false;
    let hovering = false;
    let focused = false;
    let touchTimer = 0;

    const mouse = { on: false, x: 0, y: 0, vx: 0, vy: 0, t: 0 };

    const build = () => {
      const w = host.offsetWidth;
      const h = host.offsetHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = w + pad * 2;
      height = h + pad * 2;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      dust = [];
      const r = h / 2; // pill shaped falloff
      for (let gx = step / 2 - spread; gx < w + spread; gx += step) {
        for (let gy = step / 2 - spread; gy < h + spread; gy += step) {
          // random offset so it reads as dust, not a grid
          const lx = gx + (Math.random() - 0.5) * step * 1.6;
          const ly = gy + (Math.random() - 0.5) * step * 1.6;
          const cx = clamp(lx, Math.min(r, w / 2), Math.max(w - r, w / 2));
          const outside = Math.hypot(lx - cx, ly - h / 2) - r;
          if (outside > spread) continue;

          const d = spread > 0 ? clamp(outside / spread, 0, 1) : 0;
          // fewer dots as the distance grows
          if (Math.random() > Math.pow(1 - d, falloff)) continue;

          const tx = pad + lx;
          const ty = pad + ly;
          dust.push({
            tx,
            ty,
            x: tx,
            y: ty,
            vx: 0,
            vy: 0,
            // mostly fine powder with a few bigger grains
            size: pixelSize * (0.4 + Math.pow(Math.random(), 2) * 0.9) * (1 - d * 0.4),
            // kept faint behind the label so the text stays readable
            alpha: outside <= 0 ? 0.22 : 0.95 * (1 - d * 0.65),
            color: list[Math.floor(Math.random() * list.length)],
            phase: Math.random() * Math.PI * 2,
            depth: Math.random(),
            delay: 0,
            p: 0
          });
        }
      }
    };

    // send the dust out from one point
    const burst = () => {
      const fromCursor = origin === 'cursor' && mouse.on;
      const ox = fromCursor ? mouse.x : width / 2;
      const oy = fromCursor ? mouse.y : height / 2;
      const far = Math.max(1, Math.hypot(Math.max(ox, width - ox), Math.max(oy, height - oy)));
      since = 0;

      for (const d of dust) {
        const dist = Math.hypot(d.tx - ox, d.ty - oy);
        d.delay = span * ((dist / far) * 0.5 + Math.random() * 0.2);
        // dots that are still fading out just turn around, no jump
        if (d.p > 0.02) continue;
        d.p = 0;
        d.x = ox + (Math.random() - 0.5) * 4;
        d.y = oy + (Math.random() - 0.5) * 4;
        d.vx = (Math.random() - 0.5) * 140;
        d.vy = (Math.random() - 0.5) * 140;
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? clamp((now - last) / 1000, 0, 0.033) : 1 / 60;
      last = now;
      time += dt;
      since += dt;
      ctx.clearRect(0, 0, width, height);

      const calm = Math.exp(-7 * dt);
      mouse.vx *= calm;
      mouse.vy *= calm;

      const drag = Math.exp(-damping * dt);
      const air = Math.exp(-1.8 * dt);
      const leanX = mouse.on ? (mouse.x - width / 2) * 0.1 * force : 0;
      const leanY = mouse.on ? (mouse.y - height / 2) * 0.16 * force : 0;
      let visible = false;

      for (const d of dust) {
        if (reduce) {
          d.p = active ? 1 : 0;
          d.x = d.tx;
          d.y = d.ty;
        } else if (active) {
          if (since < d.delay && d.p === 0) continue;
          d.p = Math.min(1, d.p + dt / (span * 0.45));

          // resting point, plus a slow float and a small lean toward the cursor
          const goalX = d.tx + Math.sin(time * 1.1 * speed + d.phase) * 1.8 + leanX * d.depth;
          const goalY = d.ty + Math.cos(time * 0.9 * speed + d.phase * 1.7) * 1.8 + leanY * d.depth;
          d.vx += (goalX - d.x) * stiffness * dt;
          d.vy += (goalY - d.y) * stiffness * dt;

          if (mouse.on && force > 0) {
            const dx = d.x - mouse.x;
            const dy = d.y - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < area) {
              const near = Math.pow(1 - dist / area, 2);
              // carried along by the cursor, like dust in moving air
              const carry = Math.min(1, near * 16 * force * (0.4 + d.depth) * dt);
              d.vx += (mouse.vx - d.vx) * carry;
              d.vy += (mouse.vy - d.vy) * carry;
              // and pushed gently out of its way
              const push = (near * 700 * force * dt) / Math.max(dist, 1);
              d.vx += dx * push;
              d.vy += dy * push;
            }
          }

          d.vx *= drag;
          d.vy *= drag;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
        } else if (d.p > 0) {
          // let go: float away and fade
          d.p = Math.max(0, d.p - dt / (span * (0.6 + d.depth * 0.7)));
          d.vx = d.vx * air + (d.tx - width / 2) * 0.5 * dt;
          d.vy = d.vy * air - (8 + d.depth * 22) * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
        }

        if (d.p <= 0) continue;
        visible = true;

        const twinkle = reduce || speed === 0 ? 0 : Math.sin(time * 3 * speed + d.phase);
        const size = d.size * (0.5 + 0.5 * d.p);
        ctx.globalAlpha = clamp(d.alpha * d.p * (1 + 0.25 * twinkle), 0, 1);
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x - size / 2, d.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;

      const keepGoing = active ? !reduce : visible;
      if (keepGoing) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const update = () => {
      const disabled = !!host.querySelector(':disabled, [aria-disabled="true"]');
      const next = !disabled && (hovering || focused);
      if (next !== active) {
        active = next;
        if (active) burst();
      }
      wake();
    };

    const place = (e: PointerEvent, fresh: boolean) => {
      const rect = host.getBoundingClientRect();
      const x = e.clientX - rect.left + pad;
      const y = e.clientY - rect.top + pad;
      const dt = (e.timeStamp - mouse.t) / 1000;
      if (fresh || !mouse.on) {
        mouse.vx = 0;
        mouse.vy = 0;
      } else if (dt > 0) {
        mouse.vx += (clamp((x - mouse.x) / dt, -900, 900) - mouse.vx) * 0.5;
        mouse.vy += (clamp((y - mouse.y) / dt, -900, 900) - mouse.vy) * 0.5;
      }
      mouse.on = true;
      mouse.x = x;
      mouse.y = y;
      mouse.t = e.timeStamp;
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      place(e, true);
      hovering = true;
      update();
    };
    const onMove = (e: PointerEvent) => {
      if (hovering) place(e, false);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      hovering = false;
      mouse.on = false;
      update();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      window.clearTimeout(touchTimer);
      place(e, true);
      hovering = true;
      update();
      touchTimer = window.setTimeout(() => {
        hovering = false;
        mouse.on = false;
        update();
      }, 1200);
    };
    const onFocus = (e: FocusEvent) => {
      focused = (e.target as HTMLElement).matches(':focus-visible');
      update();
    };
    const onBlur = () => {
      focused = false;
      update();
    };

    const observer = new ResizeObserver(() => {
      build();
      if (active) burst();
      wake();
    });
    observer.observe(host);
    build();

    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('focusin', onFocus);
    host.addEventListener('focusout', onBlur);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(touchTimer);
      observer.disconnect();
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('focusin', onFocus);
      host.removeEventListener('focusout', onBlur);
    };
  }, [paletteKey, origin, spread, pad, gap, pixelSize, falloff, duration, speed, reach, force]);

  const control = `relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-transparent px-7 py-3 text-sm font-semibold outline-none transition-transform duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-current disabled:cursor-not-allowed disabled:opacity-50 ${
    theme === 'light' ? 'text-zinc-900' : 'text-white'
  } ${className}`;

  return (
    <span ref={hostRef} className={`relative isolate inline-flex ${wrapperClassName}`}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute z-0 max-w-none"
        style={{ left: -pad, top: -pad }}
      />
      {rest.href !== undefined ? (
        <Link {...rest} className={control}>
          {children}
        </Link>
      ) : (
        <button type="button" {...rest} className={control}>
          {children}
        </button>
      )}
    </span>
  );
}