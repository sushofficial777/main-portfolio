'use client';

/**
 * ConnectRibbon — Herasymenko Connect page as a section.
 * Phone + email rows, pixel captions, social icons, globe, and the scroll-driven 3D ribbon.
 */

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import PixelTree from '@/components/PixelTree';
import PixelText from '@/components/PixelText/PixelText';
import PixelSocials from '@/components/PixelSocials';

const SCROLL = { length: 5600, wheel: 1, ease: 0.07, settle: 160, home: 64 };
// pixels = cells per letter height for the phone and email. Lower = chunkier, 0 = smooth
const WALL = { gap: 0.3, edge: 0.07, rows: 9, margin: 16, texture: 2.2, lens: 1.25, pixels: 28 };
const SWAY = { speed: 70, ease: 0.08, turn: 0.05, tilt: 0.03, edge: 0.06, drift: 0.014, pace: 0.0007 };
const CAPTIONS = { from: 102, duration: 1.4, out: 0.7, step: 0.1, globe: 3 };
const INTRO = { ready: 0.5 };
const REVEAL = { from: 102, duration: 1.4, step: 0.1, globe: 3 };
const GLOBE = { draw: 0.6, bleed: 5 };
const QUARTER = Math.PI / 2;
const LINES = 2 * WALL.rows + 2;
const FONTS: [string, number, string][] = [
  ['PP Neue Montreal', 700, '/herasymenko/PPNeueMontreal-Bold.woff2'],
  ['PP Neue Montreal Mono', 500, '/herasymenko/PPNeueMontrealMono-Medium.woff2'],
  ['FH Phemister', 300, '/herasymenko/FHPhemister-Light.woff2'],
];

const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const span = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
const o6 = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));
const curtain = (v: number) => `inset(${(1 - v) * (100 + 2 * GLOBE.bleed) - GLOBE.bleed}% -${GLOBE.bleed}% -${GLOBE.bleed}% -${GLOBE.bleed}%)`;

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t;
  const Y = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 28; i++) {
      t = (lo + hi) / 2;
      if (X(t) < x) lo = t;
      else hi = t;
    }
    return Y(t);
  };
}

const SOFT = bezier(0.65, 0, 0.35, 1);
const RUN = bezier(0.35, 0.1, 0.65, 0.9);
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const grow = (p: number, length: number) => SOFT(span(p, 0, length)) - SOFT(span(p, 1 - length, 1));

type Line = { kind: number; y: number; dist: number; home: boolean; above: boolean; index: number; u: number };
type Row = { bar: number; thick: number; size: number; x: number; y: number; w: number; h: number; pw: number; ph: number; box: { x: number; y: number; w: number; h: number } };
type Scene = {
  lines: Line[];
  pitch: number;
  origin: number;
  half: number;
  corner: number;
  offsets: number[];
  fit: number;
  data: Float32Array;
  index: Uint16Array;
  W: number;
  H: number;
  count: number;
  state: Float32Array;
};

const TUNE = {
  peak: 1.5, tilt: 0.3, bank: -0.16, lens: 1.25, gap: 0.3, train: 9, grow: 0.2,
  inFrom: 0.06, inTo: 0.4, outFrom: 0.6, outTo: 0.94, heroFrom: 0.3, heroTo: 0.7, rowStart: 0.03, rowStep: 0.02,
};

function face(line: Line, n: number) {
  if (n) return null;
  return { kind: line.kind, cells: line.home ? range(-3, 3) : range(1 - Math.round(TUNE.train), 0) };
}

function frame(p: number, { fit, pitch, W }: Scene) {
  const t = TUNE;
  const a = SOFT(span(p, t.inFrom, t.inTo));
  const b = SOFT(span(p, t.outFrom, t.outTo));
  const mid = a - b;
  const from = -(W / 2 + 0.8 * pitch);
  const to = (Math.round(t.train) + 0.8) * pitch + W / 2;
  return {
    zoom: 1 + (fit - 1) * grow(p, t.grow) + (t.peak - fit) * mid,
    turn: (QUARTER / 2) * (a + b),
    pan: 1 - a - b,
    tilt: t.tilt * mid,
    bank: t.bank * mid,
    row: (line: Line): [number, number, number, number] => {
      if (line.home) return [pitch * SOFT(span(p, t.heroFrom, t.heroTo)), 0, 1 - SOFT(span(p, 0.04, 0.34)), SOFT(span(p, 0.66, 0.96))];
      const start = t.rowStart + t.rowStep * line.dist;
      return [from + (to - from) * RUN(span(p, start, 1 - start)), 0, 0, 0];
    },
  };
}

const VERTEX = `
precision highp float;
attribute vec4 aA;
attribute vec4 aB;
uniform mat4 uProj;
uniform mat4 uModel;
uniform vec4 uRow[${LINES}];
uniform vec4 uGeo;
uniform float uGap;
uniform float uShift;
varying vec2 vLocal;
varying float vKind;
varying float vHome;
void main() {
  vec4 r = uRow[int(aB.x + 0.5)];
  float s = r.x + aA.x * uGeo.z + uShift * step(0.5, aA.x) + aA.y - uGap * r.z * step(aA.x, -0.5) + uGap * r.w * step(0.5, aA.x);
  float sc = aB.y < 0.5 ? min(s, uGeo.y) : max(s, uGeo.y);
  float angle = aA.w * 1.5707963 + r.y;
  float c = cos(angle);
  float n = sin(angle);
  if (c < 0.02) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  float y = aA.z * c - uGeo.w * n;
  float d = aA.z * n + uGeo.w * c - uGeo.w;
  vec3 p = aB.y < 0.5 ? vec3(uGeo.x + sc, aB.w + y, d) : vec3(uGeo.x + uGeo.y + d, aB.w + y, uGeo.y - sc);
  gl_Position = uProj * uModel * vec4(p, 1.0);
  vLocal = vec2(aA.y + sc - s, aA.z);
  vKind = aB.z;
  vHome = step(abs(aB.x - ${(WALL.rows + 0.5).toFixed(1)}), 0.6);
}`;

const FRAGMENT = `
precision highp float;
uniform sampler2D uTex;
uniform vec3 uColor;
uniform vec4 uUv0;
uniform vec4 uUv1;
uniform vec2 uBox0;
uniform vec2 uBox1;
uniform vec2 uOff;
varying vec2 vLocal;
varying float vKind;
varying float vHome;
uniform vec4 uLine0;
uniform vec4 uLine1;
uniform vec2 uHover0;
uniform vec2 uHover1;
void main() {
  bool first = vKind < 0.5;
  vec2 box = first ? uBox0 : uBox1;
  vec4 uv = first ? uUv0 : uUv1;
  vec4 line = first ? uLine0 : uLine1;
  vec2 hover = first ? uHover0 : uHover1;
  float drop = line.w * vHome;
  float x = vLocal.x - (first ? uOff.x : uOff.y);
  float y = vLocal.y + drop;
  vec2 t = vec2(x / box.x + 0.5, 0.5 - y / box.y);
  float inside = step(0.0, t.x) * step(t.x, 1.0) * step(0.0, t.y) * step(t.y, 1.0);
  float a = texture2D(uTex, mix(uv.xy, uv.zw, clamp(t, 0.0, 1.0)), -0.75).a * inside * step(vKind, 1.5);
  if (drop > 0.01 && vLocal.y < -0.5 * line.y) discard;
  float u = x / line.x + 0.5;
  if (vHome > 0.5 && y < line.z - 0.5 * line.y && u < hover.x && u > 1.0 + hover.y) discard;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor * a, a);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader');
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'program');
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
}

const m4 = {
  mul(a: Float32Array, b: Float32Array) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  scale: (s: number) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]),
  move: (x: number, y: number, z: number) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rotX(a: number) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  },
  rotY(a: number) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  },
  rotZ(a: number) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  },
};

function model({ zoom, turn, tilt, bank, pan }: { zoom: number; turn: number; tilt: number; bank: number; pan: number }, { origin, corner }: Scene) {
  let m = m4.scale(zoom);
  m = m4.mul(m, m4.rotZ(bank));
  m = m4.mul(m, m4.rotX(-tilt));
  m = m4.mul(m, m4.move(origin + corner * pan, 0, 0));
  m = m4.mul(m, m4.rotY(-turn));
  return m4.mul(m, m4.move(-(origin + corner), 0, 0));
}

function lens(W: number, H: number, depth: number) {
  const D = depth * Math.max(W, H);
  const near = D * 0.04;
  const far = D * 40;
  const a = -(far + near) / (far - near);
  const b = (-2 * far * near) / (far - near);
  return new Float32Array([(2 * D) / W, 0, 0, 0, 0, (2 * D) / H, 0, 0, 0, 0, a, -1, 0, 0, a * -D + b, D]);
}

const parseColor = (value: string) => (value.match(/[\d.]+/g) || ['255', '255', '255']).slice(0, 3).map((n) => Number(n) / 255);
const pow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(n, 1)));
const toData = (blob: Blob) => new Promise<string>((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.readAsDataURL(blob);
});
const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function loadFonts() {
  const faces = await Promise.all(FONTS.map(async ([family, weight, url]) => {
    const data = await toData(await (await fetch(url)).blob());
    return `@font-face{font-family:'${family}';font-weight:${weight};src:url(${data}) format('woff2');}`;
  }));
  return faces.join('');
}

async function snapshot(screen: HTMLElement, fonts: string, dpr: number, box: { x: number; y: number; w: number; h: number }) {
  const ruler = document.createElement('canvas').getContext('2d')!;
  const range = document.createRange();
  const parts: string[] = [];
  const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent) continue;
    const style = getComputedStyle(parent);
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ruler.font = font;
    const upper = style.textTransform === 'uppercase';
    [...(node.textContent || '')].forEach((char, i) => {
      if (!char.trim()) return;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      if (!rect) return;
      const glyph = upper ? char.toUpperCase() : char;
      const ascent = ruler.measureText(glyph).fontBoundingBoxAscent;
      const features = style.fontFeatureSettings !== 'normal' ? `font-feature-settings:${style.fontFeatureSettings};` : '';
      parts.push(`<text x="${rect.left}" y="${rect.top + ascent}" fill="${style.color}" style="font:${escape(font)};${escape(features)}">${escape(glyph)}</text>`);
    });
  }
  screen.querySelectorAll('.c-u').forEach((bar) => {
    const rect = bar.getBoundingClientRect();
    parts.push(`<rect x="${rect.left}" y="${rect.top}" width="${rect.width}" height="${rect.height}" fill="${getComputedStyle(bar).color}"/>`);
  });
  const width = Math.round(box.w * dpr);
  const height = Math.round(box.h * dpr);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><style>${fonts}</style>${parts.join('')}</svg>`;
  const image = new Image();
  image.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height);
  URL.revokeObjectURL(image.src);
  return canvas;
}

function still<T>(moves: HTMLElement[], read: () => T) {
  const saved = moves.map((el) => el.style.transform);
  moves.forEach((el) => { el.style.transform = 'none'; });
  const result = read();
  moves.forEach((el, i) => { el.style.transform = saved[i]; });
  return result;
}

function measure(center: HTMLElement, view: DOMRect): Row[] {
  return ['.c-row--phone', '.c-row--email'].map((selector) => {
    const row = center.querySelector(selector)!;
    const rect = row.querySelector('.c-move')!.getBoundingClientRect();
    // the letters can be wider than their underline, so size the strip to whichever is wider
    const w = Math.max(rect.width, row.querySelector('.c-text')!.getBoundingClientRect().width);
    const left = rect.left + rect.width / 2 - w / 2;
    const size = parseFloat(getComputedStyle(row).fontSize);
    const pad = Math.ceil(size * 0.24);
    return {
      size,
      bar: rect.width,
      thick: row.querySelector('.c-u')!.getBoundingClientRect().height,
      x: left + w / 2 - (view.left + view.width / 2),
      y: view.top + view.height / 2 - (rect.top + rect.height / 2),
      w,
      h: rect.height,
      pw: w + pad * 2,
      ph: rect.height + pad * 2,
      box: { x: left - pad, y: rect.top - pad, w: w + pad * 2, h: rect.height + pad * 2 },
    };
  });
}

// same chunky look as PixelText, applied to the big WebGL rows (the underline stays clean)
function pixelate(shot: HTMLCanvasElement, row: Row, scale: number) {
  if (!WALL.pixels) return shot;
  const cell = (row.size / WALL.pixels) * scale;
  const pad = (row.ph - row.h) / 2;
  const cut = Math.round((pad + row.h - row.thick) * scale); // stop above the underline
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round(shot.width / cell));
  small.height = Math.max(1, Math.round(cut / cell));
  const s = small.getContext('2d')!;
  s.imageSmoothingQuality = 'high';
  s.drawImage(shot, 0, 0, shot.width, cut, 0, 0, small.width, small.height);
  const ctx = shot.getContext('2d')!;
  ctx.clearRect(0, 0, shot.width, cut);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, small.width, small.height, 0, 0, shot.width, cut);
  return shot;
}

async function texture(fonts: string, screen: HTMLElement, moves: HTMLElement[], rows: Row[], limit: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const gutter = 8;
  const widest = Math.max(...rows.map((r) => r.pw));
  const tall = rows.reduce((sum, r) => sum + r.ph, 0);
  const scale = Math.min(dpr * WALL.texture, (limit - gutter * 2) / widest, (limit - gutter * 3) / tall);
  const shots: HTMLCanvasElement[] = [];
  for (const row of rows) {
    const shot = await still(moves, () => snapshot(screen, fonts, scale, row.box));
    shots.push(pixelate(shot, row, scale));
  }
  const width = pow2(Math.max(...shots.map((s) => s.width)) + gutter * 2);
  const height = pow2(shots.reduce((sum, s) => sum + s.height, 0) + gutter * 3);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  let y = gutter;
  const uvs = shots.map((shot) => {
    ctx.drawImage(shot, gutter, y);
    const uv = [gutter / width, y / height, (gutter + shot.width) / width, (y + shot.height) / height];
    y += shot.height + gutter;
    return uv;
  });
  return { canvas, uvs };
}

function build(rows: Row[], W: number) {
  const [phone, email] = rows;
  const side = phone.y - email.y;
  const wide = Math.max(phone.w, email.w);
  const pitch = wide + TUNE.gap * Math.max(phone.size, email.size);
  const origin = email.x;
  const half = side / 2;
  const corner = pitch / 2;
  const lines: Line[] = [];
  for (let i = WALL.rows; i >= 1; i--) lines.push({ kind: i % 2, y: phone.y + i * side, dist: i, home: false, above: true, index: 0, u: 0 });
  lines.push({ kind: 0, y: phone.y, dist: 0, home: true, above: true, index: 0, u: 0 });
  lines.push({ kind: 1, y: email.y, dist: 0, home: true, above: false, index: 0, u: 0 });
  for (let i = 1; i <= WALL.rows; i++) lines.push({ kind: (i + 1) % 2, y: email.y - i * side, dist: i, home: false, above: false, index: 0, u: 0 });
  lines.forEach((line, i) => {
    line.index = i;
    line.u = i / (lines.length - 1);
  });

  const data: number[] = [];
  const index: number[] = [];
  lines.forEach((line) => {
    for (let n = 0; n < 4; n++) {
      const next = face(line, n);
      if (!next) continue;
      next.cells.forEach((k) => {
        const kind = next.cells.includes(k) ? next.kind : 2;
        for (let wall = 0; wall < 2; wall++) {
          const base = data.length / 8;
          const left = k > 0 ? -corner : corner - pitch;
          const right = left + pitch;
          [[left, -half], [right, -half], [right, half], [left, half]].forEach(([along, across]) => {
            data.push(k, along, across, -n, line.index, wall, kind, line.y);
          });
          index.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      });
    }
  });

  return {
    lines, pitch, origin, half, corner,
    offsets: [phone.x - origin, email.x - origin],
    fit: (W - (2 * WALL.margin * W) / 1440) / Math.max(phone.w, email.w),
    data: new Float32Array(data),
    index: new Uint16Array(index),
  };
}

function splitLines(el: HTMLElement) {
  const text = el.textContent || '';
  el.textContent = '';
  const outer = document.createElement('span');
  outer.className = 'line';
  const inner = document.createElement('span');
  inner.className = 'line-inner';
  inner.textContent = text;
  outer.appendChild(inner);
  el.appendChild(outer);
  return [inner];
}

async function mountRibbon(root: HTMLElement, signal: AbortSignal) {
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const screen = stage.querySelector<HTMLElement>('[data-screen]')!;
  const center = screen.querySelector<HTMLElement>('.c-center')!;
  const moves = [...center.querySelectorAll<HTMLElement>('.c-move')];
  const canvas = root.querySelector<HTMLCanvasElement>('.s-canvas')!;

  await document.fonts.ready;
  if (signal.aborted) return;

  const steps: HTMLElement[][] = [];
  // data-reveal is for plain text only: it replaces the element's content
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    const base = Number(el.dataset.reveal);
    splitLines(el).forEach((inner, i) => { (steps[base + i] ||= []).push(inner); });
  });
  root.querySelectorAll<HTMLElement>('[data-reveal-block]').forEach((el) => {
    (steps[Number(el.dataset.revealBlock)] ||= []).push(el);
  });
  const inners = steps.flat();
  const masks = inners.map((inner) => inner.parentElement!);
  // the social icons appear and hide together with the globe
  const globes = [...root.querySelectorAll<HTMLElement>('.c-globe, .c-socials')];

  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, depth: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL is not supported');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
  const { program, uniforms } = createProgram(gl, VERTEX, FRAGMENT);
  gl.useProgram(program);
  const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192);
  const uRow = gl.getUniformLocation(program, 'uRow[0]');
  const vbo = gl.createBuffer();
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  [['aA', 0], ['aB', 16]].forEach(([attribute, offset]) => {
    const loc = gl.getAttribLocation(program, attribute as string);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 32, offset as number);
  });
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(uniforms.uTex, 0);
  gl.uniform3fv(uniforms.uColor, parseColor(getComputedStyle(center.querySelector('.c-row')!).color));
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const fonts = await loadFonts();
  if (signal.aborted) return;
  // lock the page before measuring: hiding the scrollbar changes the layout width
  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  signal.addEventListener('abort', () => { document.body.style.overflow = previousOverflow; });
  let scene: Scene | null = null;
  let key = '';
  let drawn = '';
  let lineInfo: number[][] = [];

  const capture = async () => {
    await document.fonts.ready;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const view = canvas.getBoundingClientRect();
    const W = view.width;
    const H = view.height;
    const next = `${W}|${H}|${dpr}`;
    if (scene && key === next) return;
    const rows = still(moves, () => measure(center, view));
    // only the center block is captured, so PixelText's hidden words are skipped
    const { canvas: image, uvs } = await texture(fonts, center, moves, rows, limit);
    if (signal.aborted) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    const wall = build(rows, W);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, wall.data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, wall.index, gl.STATIC_DRAW);
    gl.uniform4fv(uniforms.uUv0, uvs[0]);
    gl.uniform4fv(uniforms.uUv1, uvs[1]);
    gl.uniform2f(uniforms.uBox0, rows[0].pw, rows[0].ph);
    gl.uniform2f(uniforms.uBox1, rows[1].pw, rows[1].ph);
    gl.uniform2fv(uniforms.uOff, wall.offsets);
    gl.uniform4f(uniforms.uGeo, wall.origin, wall.corner, wall.pitch, wall.half);
    gl.uniform1f(uniforms.uGap, W);
    gl.uniform1f(uniforms.uShift, 2 * wall.corner - wall.pitch);
    gl.uniformMatrix4fv(uniforms.uProj, false, lens(W, H, TUNE.lens));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    lineInfo = rows.map((row) => [row.bar, row.h, row.thick * 1.4]);
    drawn = '';
    scene = { ...wall, W, H, count: wall.index.length, state: new Float32Array(LINES * 4) };
    key = next;
  };

  const captionLines = (selector: string) => [...screen.querySelectorAll(selector)].flatMap((el) => [...el.querySelectorAll<HTMLElement>('.line-inner')]);
  let groups: HTMLElement[][] = [];
  const find = () => { groups = [captionLines('.c-note'), captionLines('.c-foot--top'), captionLines('.c-foot--bottom')]; };
  const lastCaption = [1, 1, 1, 1];
  const scrub = (amounts: number[]) => {
    if (!groups.length) find();
    [...groups, globes].forEach((items, i) => {
      const v = amounts[i];
      if (lastCaption[i] === v) return;
      lastCaption[i] = v;
      if (items === globes) {
        gsap.killTweensOf(items);
        gsap.set(items, { opacity: 1, clipPath: curtain(v), visibility: v ? '' : 'hidden' });
        return;
      }
      if (!items.length) return;
      items.forEach((inner) => inner.parentElement?.classList.toggle('is-in', v === 1));
      gsap.set(items, { yPercent: CAPTIONS.from * (1 - v), visibility: v ? '' : 'hidden' });
    });
  };

  await capture();
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  if (signal.aborted) return;

  gsap.set(inners, { yPercent: REVEAL.from });
  gsap.set(masks, { visibility: 'hidden' });
  gsap.set(globes, { opacity: 0 });
  gsap.set(masks, { visibility: '' });
  // from here on the canvas is the only thing drawing the two rows; the HTML stays for links and hover
  stage.classList.add('is-ready', 'is-gl');
  canvas.style.visibility = 'visible';
  steps.forEach((items, i) => {
    gsap.to(items, {
      yPercent: 0,
      duration: REVEAL.duration,
      ease: o6,
      delay: i * REVEAL.step,
      onComplete: () => items.forEach((inner) => inner.parentElement?.classList.add('is-in')),
    });
  });
  gsap.to(globes, { opacity: 1, duration: REVEAL.duration, ease: o6, delay: REVEAL.globe * REVEAL.step });
  gsap.set(globes, { clipPath: curtain(0) });
  gsap.to(globes, { clipPath: curtain(1), duration: GLOBE.draw, ease: SOFT, delay: CAPTIONS.globe * CAPTIONS.step });

  const scroll = { target: 0, current: 0 };
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
    scroll.target = clamp(scroll.target + event.deltaY * unit * SCROLL.wheel, 0, SCROLL.length);
  };

  let live = false;
  let mouse: { x: number; y: number } | null = null;
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    mouse = { x: event.clientX, y: event.clientY };
    center.querySelectorAll('.c-row.is-hover').forEach((row) => row.classList.remove('is-hover'));
  };
  window.addEventListener('pointermove', onMove);

  const bars = moves.map((el) => el.querySelector<HTMLElement>('.c-u')!);
  const slide = (bar: HTMLElement, pseudo: string, width: number) => {
    const value = getComputedStyle(bar, pseudo).transform;
    return value && value !== 'none' ? new DOMMatrixReadOnly(value).m41 / width : 0;
  };

  let drift = 0;
  let last = performance.now();
  let frameId = 0;
  const tick = (now: number) => {
    if (signal.aborted) return;
    const dt = Math.min((now - last) / 16.667, 4);
    last = now;
    const before = scroll.current;
    scroll.current += (scroll.target - scroll.current) * (1 - (1 - SCROLL.ease) ** dt);
    if (Math.abs(scroll.target - scroll.current) < 0.01) scroll.current = scroll.target;
    const velocity = dt > 0 ? (scroll.current - before) / dt : 0;
    const p = Math.min(scroll.current / (SCROLL.length - SCROLL.settle), 1);
    const nextLive = scroll.current > (scroll.target < scroll.current ? SCROLL.home : 0.5) && scroll.current < SCROLL.length - SCROLL.settle;
    if (nextLive !== live) {
      live = nextLive;
      center.style.visibility = live ? 'hidden' : '';
      if (live) center.querySelectorAll('.c-row.is-hover').forEach((row) => row.classList.remove('is-hover'));
      if (!live && mouse) {
        const under = document.elementFromPoint(mouse.x, mouse.y);
        const row = under && under.closest('.c-row');
        if (row) row.classList.add('is-hover');
      }
    }
    const hide = [0, 0.1], show = [0.87, 0.96], step = 0.15;
    const room = 1 - step * 3;
    const q = scroll.current / SCROLL.length;
    const phase = q < 0.5 ? 1 - span(q, hide[0], hide[1]) : span(q, show[0], show[1]);
    scrub(Array.from({ length: 4 }, (_, i) => SOFT(span(phase - step * (i === 3 ? 0 : i), 0, room))));

    if (!scene) {
      frameId = requestAnimationFrame(tick);
      return;
    }
    const rowState = lineInfo.map(([width, height], i) => [
      (Number(gsap.getProperty(moves[i], 'yPercent')) / 100) * height,
      slide(bars[i], '::before', width),
      slide(bars[i], '::after', width),
    ]);
    const state = `${p}|${rowState.join()}`;
    if (live || state !== drawn) {
      drawn = state;
      rowState.forEach(([drop, before, after], i) => {
        const [width, height, thick] = lineInfo[i];
        gl.uniform4f(i ? uniforms.uLine1 : uniforms.uLine0, width, height, thick, drop);
        gl.uniform2f(i ? uniforms.uHover1 : uniforms.uHover0, before, after);
      });
      drift += (Math.max(-1, Math.min(1, velocity / SWAY.speed)) - drift) * SWAY.ease;
      const edge = Math.max(0, Math.min(1, p / SWAY.edge, (1 - p) / SWAY.edge));
      const sway = drift * edge;
      const idle = Math.sin(performance.now() * SWAY.pace) * SWAY.drift * edge;
      const view = frame(p, scene);
      view.turn += SWAY.turn * sway + idle;
      view.tilt += SWAY.tilt * sway;
      scene.lines.forEach((line) => scene!.state.set(view.row(line), line.index * 4));
      gl.uniform4fv(uRow, scene.state);
      gl.uniformMatrix4fv(uniforms.uModel, false, model(view, scene));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, scene.count, gl.UNSIGNED_SHORT, 0);
    }
    frameId = requestAnimationFrame(tick);
  };
  frameId = requestAnimationFrame(tick);

  let timer = 0;
  const onResize = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (!signal.aborted) capture(); }, 150);
  };

  window.addEventListener('resize', onResize);

  signal.addEventListener('abort', () => {
    window.removeEventListener('wheel', onWheel, true);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('resize', onResize);
    cancelAnimationFrame(frameId);
    clearTimeout(timer);
    gsap.killTweensOf(root.querySelectorAll('*'));
  });

  const opening = gsap.globalTimeline.getChildren(false, true, false);
  const main = opening.filter((tween) => tween.targets().some((target: any) => target instanceof Node && center.contains(target)));
  await new Promise<void>((done) => {
    const check = () => (signal.aborted || main.every((tween) => tween.progress() >= INTRO.ready) ? done() : requestAnimationFrame(check));
    check();
  });
  if (signal.aborted) return;

  window.addEventListener('wheel', onWheel, { passive: false, capture: true });
}

const CSS = `
@font-face{font-family:"PP Neue Montreal";src:url("/herasymenko/PPNeueMontreal-Bold.woff2") format("woff2");font-weight:700;font-style:normal;font-display:block}
@font-face{font-family:"PP Neue Montreal Mono";src:url("/herasymenko/PPNeueMontrealMono-Medium.woff2") format("woff2");font-weight:500;font-style:normal;font-display:block}
@font-face{font-family:"FH Phemister";src:url("/herasymenko/FHPhemister-Light.woff2") format("woff2");font-weight:300;font-style:normal;font-display:block}
.cr-root{--px:calc(clamp(1024px,100vw,2560px)/1440);--green:#ededed;--black:#121212;--cap-bold:0.0215em;--cap-height:0.715em;position:relative;width:100%;height:100vh;overflow:hidden;background:var(--black);color:var(--green);-webkit-font-smoothing:antialiased}
.cr-root .c-tree{position:absolute;left:50%;top:50%;width:min(78vw,740px);transform:translate(-50%,-50%);pointer-events:none}
.cr-root .s-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;visibility:hidden}
.cr-root .c-stage{visibility:hidden;position:absolute;inset:0}
.cr-root .c-stage.is-ready{visibility:visible}
.cr-root .c-stage.is-gl .c-text,.cr-root .c-stage.is-gl .c-u{opacity:0}
.cr-root .c-screen{position:relative;width:100%;height:100%}
.cr-root .blend{position:absolute;color:var(--green)}
.cr-root .h3{font-family:"PP Neue Montreal",var(--font-geist-sans),sans-serif;font-weight:700;font-size:calc(14*var(--px));line-height:.8;letter-spacing:-.01em;text-transform:uppercase;white-space:nowrap}
.cr-root .c-center{position:absolute;top:50%;left:50%;width:calc(1000*var(--px));display:flex;flex-direction:column;align-items:center;gap:calc(24*var(--px));transform:translate(-50%,-50%)}
.cr-root .c-row{position:relative;display:block;color:var(--green);font-size:calc(112*var(--px));line-height:.8;text-transform:uppercase;white-space:nowrap;text-decoration:none}
.cr-root .c-mask{display:block;overflow:hidden;padding-top:.12em;margin-top:-.12em}
.cr-root .c-mask.is-in{overflow:visible}
.cr-root .c-move{position:relative;display:flex;flex-direction:column;align-items:center;padding-bottom:calc(17*var(--px));will-change:transform}
.cr-root .c-text{display:flow-root;height:var(--cap-h)}
.cr-root .c-text>span{display:block;margin-top:calc(-1*var(--cap))}
.cr-root .c-row--phone{font-family:"FH Phemister",var(--font-newsreader),serif;font-weight:300;letter-spacing:calc(-3.36*var(--px));--cap:.1em;--cap-h:.7em}
.cr-root .c-row--email{align-self:stretch;font-family:"PP Neue Montreal",var(--font-geist-sans),sans-serif;font-weight:700;letter-spacing:calc(-4.48*var(--px));--cap:var(--cap-bold);--cap-h:var(--cap-height)}
.cr-root .c-u{position:absolute;left:0;right:0;bottom:0;height:calc(5*var(--px));overflow:hidden;pointer-events:none}
.cr-root .c-u::before,.cr-root .c-u::after{content:"";position:absolute;inset:0;background:var(--green);will-change:transform}
.cr-root .c-u::before{transition:transform .735s cubic-bezier(.625,.05,0,1) .1s}
.cr-root .c-u::after{transform:translateX(-102%);transition:transform .735s cubic-bezier(.625,.05,0,1)}
.cr-root .c-row:hover .c-u::before,.cr-root .c-row.is-hover .c-u::before{transform:translateX(102%);transition:transform .735s cubic-bezier(.625,.05,0,1)}
.cr-root .c-row:hover .c-u::after,.cr-root .c-row.is-hover .c-u::after{transform:translateX(0);transition:transform .735s cubic-bezier(.625,.05,0,1) .1s}
.cr-root .c-foot{margin:0;margin-top:calc(-1*var(--cap-bold))}
.cr-root .c-note{margin:0;top:calc(50% - 12.5*var(--px));font-size:calc(20*var(--px));line-height:1.25}
.cr-root .c-note--l{left:calc(16*var(--px))}
.cr-root .c-note--r{right:calc(16*var(--px));text-align:right}
.cr-root .c-foot--top{top:calc(100% - 42*var(--px));left:calc(50% - 94*var(--px))}
.cr-root .c-foot--bottom{top:calc(100% - 26*var(--px));left:calc(50% - 45*var(--px))}
.cr-root .c-globe{position:absolute;left:calc(50% - .08*var(--px));bottom:calc(58*var(--px));width:calc(72.96*var(--px));height:calc(32*var(--px));transform:translateX(-50%)}
.cr-root .c-globe>img{position:absolute;top:-.14%;left:0;display:block;width:100%;height:100.14%;max-width:none;filter:brightness(0) invert(93%)}
.cr-root .line{display:block;position:relative;overflow:hidden;margin-bottom:calc(-1*var(--ext,.12em))}
.cr-root .line.is-in{overflow:visible}
.cr-root .line-inner{display:block;padding-bottom:var(--ext,.12em);white-space:nowrap}
.cr-root .c-block{display:contents}
@media (max-width:1023px){
.cr-root{--px:calc(min(100vw,480px)/375)}
.cr-root .c-center{width:100%;gap:calc(24*var(--k));padding:0 calc(16*var(--px));--fs:calc(min(100vw - 32*var(--px),110svh)/8.886);--k:var(--fs)/112}
.cr-root .c-row{font-size:var(--fs)}
.cr-root .c-row--phone{letter-spacing:-.03em}
.cr-root .c-row--email{letter-spacing:-.04em}
.cr-root .c-move{padding-bottom:calc(17*var(--k))}
.cr-root .c-u{height:calc(5*var(--k))}
.cr-root .c-block .c-globe{position:relative;left:auto;bottom:auto;flex-shrink:0;width:calc(72.96*12/14*1.25*var(--px));height:calc(32*12/14*1.25*var(--px));margin-bottom:calc((16 - 3.46)*var(--px));transform:none}
.cr-root .c-block{position:absolute;left:50%;display:flex;flex-direction:column;align-items:center;transform:translateX(-50%)}
.cr-root .c-screen{--fs:calc(min(100vw - 32*var(--px),110svh)/8.886);--edge:calc(50% + .96*var(--fs) + 32*var(--px))}
.cr-root .c-block--top{bottom:var(--edge);flex-direction:row;gap:calc(20*var(--px));font-size:calc(12*var(--px));white-space:nowrap}
.cr-root .c-block--bottom{display:contents}
.cr-root .c-block--bottom .c-globe{position:absolute;left:50%;bottom:calc(83.2*var(--px));margin:0;transform:translateX(-50%)}
.cr-root .c-screen .c-block--bottom .c-foot.blend{position:absolute;top:var(--edge);left:50%;transform:translateX(-50%);white-space:nowrap}
.cr-root .c-screen .c-block--bottom .c-foot--bottom.blend{top:calc(var(--edge) + 15*var(--px))}
.cr-root .c-row::before{content:"";position:absolute;inset:calc(-6*var(--px)) 0}
.cr-root .c-screen .c-block .blend{position:relative;top:auto;left:auto;right:auto;margin-top:0;font-size:calc(12*var(--px));line-height:1.25;text-align:center;white-space:normal;--ext:0}
.cr-root .c-screen .c-block .c-note{font-size:calc(16*var(--px))}

@media (max-width:1023px) and (max-height:560px){
.cr-root .c-screen{--edge:calc(50% + .96*var(--fs) + 12*var(--px))}
.cr-root .c-block--bottom .c-globe{bottom:calc(44*var(--px))}
.cr-root .c-row--email{align-self:center}
}
`;

export default function ConnectRibbon() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const control = new AbortController();
    mountRibbon(root, control.signal).catch((err) => {
      console.error(err);
      root.querySelector('[data-stage]')?.classList.add('is-ready');
    });
    return () => control.abort();
  }, []);

  return (
    <section ref={rootRef} id="contact" className="cr-root relative z-10" aria-label="Connect">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="c-tree">
        <PixelTree pixelSize={5} color={[138, 138, 138]} accent={[138, 138, 138]} />
      </div>
      <canvas className="s-canvas" />
      <div className="c-stage" data-stage="">
        <div className="c-screen" data-screen="">
          <div className="c-center">
            <a className="c-row c-row--phone" href="https://t.me/sushil_dev" target="_blank" rel="noopener">
              <span className="c-mask">
                <span className="c-move" data-reveal-block="0">
                  <span className="c-text"><span>+91 9661904531</span></span>
                  <span className="c-u" aria-hidden="true" />
                </span>
              </span>
            </a>
            <a className="c-row c-row--email" href="mailto:sushfreelanc777@gmail.com">
              <span className="c-mask">
                <span className="c-move" data-reveal-block="1">
                  <span className="c-text">
                    <span>hello@sushil.com</span>
                  </span>
                  <span className="c-u" aria-hidden="true" />
                </span>
              </span>
            </a>
          </div>

          <div className="c-block c-block--top">
            <div className="blend h3 c-note c-note--l">
              <span className="line">
                <span className="line-inner" data-reveal-block="2">
                  <PixelText className='text-[#959595]  text-[18px]' words={['No forms', 'No bots']} rows={11} interval={3200} scatter={1} />
                </span>
              </span>
            </div>
            <div className="blend h3 c-note c-note--r">
              <span className="line">
                <span className="line-inner" data-reveal-block="2">
                  <PixelText
                   className='text-[#959595]  text-[18px]'
                    words={['Direct line', 'Just say hi']}
                    rows={11}
                    interval={4100}
                    scatter={1}
                    align="right"
                    direction="right"
                  />
                </span>
              </span>
            </div>
          </div>

          {/* <div className="c-block c-block--bottom">
            <div className="c-globe"><img src="/globe.svg" alt="" /></div>
          </div> */}

          <PixelSocials />
        </div>
      </div>
    </section>
  );
}