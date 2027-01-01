'use client'

import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import styles from './PixelText.module.css'

type Direction = 'left' | 'right' | 'random'
type Align = 'left' | 'center' | 'right'

type Props = {
  words: string[] // the texts to cycle through
  interval?: number // ms between swaps
  rows?: number // pixel rows over the text height (more = smaller pixels)
  grid?: number // pixels across the word, same idea as PixelIcon (lower = chunkier)
  sweep?: number // ms for the shuffle to travel across the text
  jitter?: number // ms of random stagger per pixel (more = messier)
  direction?: Direction // 'left' → shuffle starts on the left
  scatter?: number // how many pixels each pixel wanders from the letters (0 = clean morph)
  align?: Align
  color?: string // override the text colour (canvas can't follow CSS colour changes by itself)
  className?: string
}

type Layout = {
  w: number
  h: number
  dpr: number
  W: number
  H: number
  pixel: number
  cols: number
  rows: number
  xs: Int32Array // device-px column edges (cols + 1)
  ys: Int32Array // device-px row edges (rows + 1)
}

/** One word, pixelated: the picture plus the list of lit cells the shuffle moves around. */
type Bitmap = {
  canvas: HTMLCanvasElement
  cells: Int32Array // lit cell indices (r * cols + c), sorted left → right
  alpha: Float32Array // opacity of each lit cell
}

function computeLayout(box: HTMLElement, rows: number, grid?: number): Layout {
  const rect = box.getBoundingClientRect()
  const w = Math.max(1, Math.ceil(rect.width))
  const h = Math.max(1, Math.ceil(rect.height))
  const dpr = window.devicePixelRatio || 1
  const pixel = Math.max(1, Math.round(grid ? w / grid : h / rows))
  const cols = Math.max(1, Math.round(w / pixel))
  const rws = Math.max(1, Math.round(h / pixel))
  const W = Math.ceil(w * dpr)
  const H = Math.ceil(h * dpr)
  const xs = new Int32Array(cols + 1)
  const ys = new Int32Array(rws + 1)
  for (let c = 0; c <= cols; c++) xs[c] = Math.round((c * W) / cols)
  for (let r = 0; r <= rws; r++) ys[r] = Math.round((r * H) / rws)
  return { w, h, dpr, W, H, pixel, cols, rows: rws, xs, ys }
}

function rasterize(
  raw: string,
  style: CSSStyleDeclaration,
  L: Layout,
  align: Align,
  fill: string
): Bitmap {
  const text =
    style.textTransform === 'uppercase'
      ? raw.toUpperCase()
      : style.textTransform === 'lowercase'
        ? raw.toLowerCase()
        : raw

  const canvas = document.createElement('canvas')
  canvas.width = L.W
  canvas.height = L.H
  const empty = { canvas, cells: new Int32Array(0), alpha: new Float32Array(0) }
  const s = canvas.getContext('2d')
  if (!s) return empty

  s.setTransform(L.dpr, 0, 0, L.dpr, 0, 0)
  s.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  s.fillStyle = fill
  s.textBaseline = 'middle'
  s.textAlign = align
  if ('letterSpacing' in s) {
    s.letterSpacing = style.letterSpacing
  }
  const x = align === 'center' ? L.w / 2 : align === 'right' ? L.w : 0
  s.fillText(text, x, L.h / 2)

  // sample the smooth text down to the pixel grid
  const small = document.createElement('canvas')
  small.width = L.cols
  small.height = L.rows
  const m = small.getContext('2d', { willReadFrequently: true })
  if (!m) return empty
  m.imageSmoothingEnabled = false
  m.drawImage(canvas, 0, 0, L.cols, L.rows)
  const data = m.getImageData(0, 0, L.cols, L.rows).data

  // collect lit cells column by column, so neighbouring pixels pair up when morphing
  const cells: number[] = []
  const alpha: number[] = []
  for (let c = 0; c < L.cols; c++) {
    for (let r = 0; r < L.rows; r++) {
      const a = data[(r * L.cols + c) * 4 + 3]
      if (a > 8) {
        cells.push(r * L.cols + c)
        alpha.push(a / 255)
      }
    }
  }
  const bmp = { canvas, cells: Int32Array.from(cells), alpha: Float32Array.from(alpha) }
  if (L.pixel <= 1) return bmp // fine enough: keep the smooth text

  // repaint as chunky cells on the exact grid the shuffle uses
  s.setTransform(1, 0, 0, 1, 0, 0)
  s.clearRect(0, 0, L.W, L.H)
  s.fillStyle = fill
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i] % L.cols
    const r = (cells[i] / L.cols) | 0
    s.globalAlpha = alpha[i]
    s.fillRect(L.xs[c], L.ys[r], L.xs[c + 1] - L.xs[c], L.ys[r + 1] - L.ys[r])
  }
  s.globalAlpha = 1
  return bmp
}

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const ALPHA_LEVELS = 8

function PixelText({
  words,
  interval = 2500,
  rows = 6,
  grid,
  sweep = 400,
  jitter = 200,
  direction = 'left',
  scatter = 2,
  align = 'left',
  color,
  className,
}: Props) {
  const [index, setIndex] = useState(0) // only for the screen-reader text
  const [width, setWidth] = useState<number>()
  const wordsKey = words.join('\u0001')

  const boxRef = useRef<HTMLSpanElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const indexRef = useRef(0)
  const layoutRef = useRef<Layout | null>(null)
  const cacheRef = useRef(new Map<number, Bitmap>())
  const busyRef = useRef(false)
  const wordsRef = useRef(words)
  const colorRef = useRef(color)
  wordsRef.current = words
  colorRef.current = color
  const api = useRef({
    bitmap: (_i: number): Bitmap | null => null,
    paintStatic: () => {},
  })

  // 1. width of the widest word → box never jumps in size between words
  useLayoutEffect(() => {
    const m = measureRef.current
    if (!m) return
    const update = () => {
      const w = Math.max(
        0,
        ...Array.from(m.children).map((c) => (c as HTMLElement).offsetWidth)
      )
      setWidth(Math.ceil(w))
    }
    update()
    let alive = true
    document.fonts?.ready.then(() => alive && update())
    const ro = new ResizeObserver(update)
    ro.observe(m)
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [wordsKey])

  // 2. layout + cached word bitmaps + static paint
  useLayoutEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!box || !canvas) return
    const cache = cacheRef.current

    const bitmap = (i: number) => {
      const L = layoutRef.current
      if (!L) return null
      let bmp = cache.get(i)
      if (!bmp) {
        const style = getComputedStyle(box)
        bmp = rasterize(
          wordsRef.current[i] ?? '',
          style,
          L,
          align,
          colorRef.current ?? style.color
        )
        cache.set(i, bmp)
      }
      return bmp
    }

    const paintStatic = () => {
      const L = layoutRef.current
      const ctx = canvas.getContext('2d')
      if (!L || !ctx) return
      ctx.clearRect(0, 0, L.W, L.H)
      const bmp = bitmap(indexRef.current)
      if (bmp) ctx.drawImage(bmp.canvas, 0, 0)
    }

    const relayout = (force: boolean) => {
      const L = computeLayout(box, rows, grid)
      const prev = layoutRef.current
      if (!force && prev && prev.W === L.W && prev.H === L.H && prev.dpr === L.dpr) return
      layoutRef.current = L
      cache.clear()
      canvas.width = L.W
      canvas.height = L.H
      canvas.style.width = `${L.w}px`
      canvas.style.height = `${L.h}px`
      if (!busyRef.current) paintStatic()
    }

    api.current = { bitmap, paintStatic }
    relayout(true)

    let alive = true
    document.fonts?.ready.then(() => alive && relayout(true))
    const ro = new ResizeObserver(() => relayout(false))
    ro.observe(box)
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [wordsKey, rows, grid, align, width])

  // recolor without rebuilding layout — hover only swaps the fill
  useLayoutEffect(() => {
    cacheRef.current.clear()
    if (!busyRef.current) api.current.paintStatic()
  }, [color])

  // 3. the loop: old pixels scatter → shuffle → land as the next word
  useEffect(() => {
    if (words.length < 2) return
    const box = boxRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!box || !canvas || !ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const half = sweep + jitter // scatter takes `half`, gather takes `half`
    const gap = Math.max(interval, half * 2 + 100)
    const move = half * 0.55 // how long one pixel spends travelling
    const lead = half - move // max stagger before it starts

    let timer = 0
    let raf = 0
    let onScreen = true

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
    })
    io.observe(box)

    const commit = (i: number) => {
      indexRef.current = i
      setIndex(i)
    }
    const schedule = (ms: number) => {
      timer = window.setTimeout(run, ms)
    }

    // stagger 0..lead, driven by column so the shuffle travels across the word
    const stagger = (col: number, cols: number) => {
      const t =
        direction === 'random'
          ? Math.random()
          : direction === 'left'
            ? col / Math.max(1, cols - 1)
            : 1 - col / Math.max(1, cols - 1)
      return ((t * sweep + Math.random() * jitter) / Math.max(1, half)) * lead
    }

    function run() {
      const from = indexRef.current
      const to = (from + 1) % words.length
      const L = layoutRef.current
      const A = api.current.bitmap(from)
      const B = api.current.bitmap(to)

      if (reduce || !L || !A || !B || document.hidden || !onScreen) {
        commit(to)
        api.current.paintStatic()
        return schedule(gap)
      }

      // pair every old pixel with a new pixel (both sorted left → right)
      const nA = A.cells.length
      const nB = B.cells.length
      const N = Math.max(nA, nB, 1)
      const sx = new Float32Array(N), sy = new Float32Array(N) // start (old word)
      const mx = new Float32Array(N), my = new Float32Array(N) // shuffled spot
      const ex = new Float32Array(N), ey = new Float32Array(N) // end (new word)
      const a0 = new Float32Array(N), a1 = new Float32Array(N)
      const d1 = new Float32Array(N), d2 = new Float32Array(N)

      for (let k = 0; k < N; k++) {
        if (nA) {
          const j = Math.floor((k * nA) / N)
          sx[k] = A.cells[j] % L.cols
          sy[k] = (A.cells[j] / L.cols) | 0
          a0[k] = A.alpha[j]
        } else {
          sx[k] = Math.random() * L.cols
          sy[k] = Math.random() * L.rows
        }
        if (nB) {
          const j = Math.floor((k * nB) / N)
          ex[k] = B.cells[j] % L.cols
          ey[k] = (B.cells[j] / L.cols) | 0
          a1[k] = B.alpha[j]
        } else {
          ex[k] = sx[k]
          ey[k] = sy[k]
        }
        // crumble in place: wander only a few pixels away from its own letter
        mx[k] = sx[k] + Math.round((Math.random() * 2 - 1) * scatter)
        my[k] = sy[k] + Math.round((Math.random() * 2 - 1) * scatter)
        d1[k] = stagger(sx[k], L.cols)
        d2[k] = stagger(ex[k], L.cols)
      }

      const style = getComputedStyle(box!)
      const ink = colorRef.current ?? style.color
      const paths: Path2D[] = []
      busyRef.current = true
      let swapped = false
      const start = performance.now()

      const finish = () => {
        busyRef.current = false
        if (!swapped) commit(to)
        api.current.paintStatic()
      }

      const tick = (now: number) => {
        // layout changed mid-shuffle → just land on the new word
        if (layoutRef.current !== L) {
          finish()
          return schedule(gap)
        }
        const t = now - start
        if (t >= half * 2) {
          finish()
          return schedule(gap - half * 2)
        }
        if (!swapped && t >= half) {
          swapped = true
          commit(to) // screen readers hear the new word mid-shuffle
        }

        for (let b = 0; b < ALPHA_LEVELS; b++) paths[b] = new Path2D()
        const gather = t >= half
        const maxC = L.cols - 1
        const maxR = L.rows - 1

        for (let k = 0; k < N; k++) {
          let x: number, y: number, a: number
          if (!gather) {
            const p = ease(clamp01((t - d1[k]) / move))
            x = sx[k] + (mx[k] - sx[k]) * p
            y = sy[k] + (my[k] - sy[k]) * p
            a = nA ? a0[k] : a1[k] * p
          } else {
            const p = ease(clamp01((t - half - d2[k]) / move))
            x = mx[k] + (ex[k] - mx[k]) * p
            y = my[k] + (ey[k] - my[k]) * p
            a = nB ? a0[k] + (a1[k] - a0[k]) * p : a0[k] * (1 - p)
          }
          if (a <= 0.02) continue
          // snap to the grid so it always looks like pixels, never smooth motion
          const c = Math.round(x)
          const r = Math.round(y)
          if (c < 0 || r < 0 || c > maxC || r > maxR) continue // drop, never pile on the edge
          const bucket = Math.min(ALPHA_LEVELS - 1, Math.floor(a * ALPHA_LEVELS))
          paths[bucket].rect(L.xs[c], L.ys[r], L.xs[c + 1] - L.xs[c], L.ys[r + 1] - L.ys[r])
        }

        ctx!.clearRect(0, 0, L.W, L.H)
        ctx!.fillStyle = ink
        for (let b = 0; b < ALPHA_LEVELS; b++) {
          ctx!.globalAlpha = (b + 1) / ALPHA_LEVELS
          ctx!.fill(paths[b])
        }
        ctx!.globalAlpha = 1

        raf = requestAnimationFrame(tick)
      }

      raf = requestAnimationFrame(tick)
    }

    schedule(gap)

    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      io.disconnect()
      busyRef.current = false
      api.current.paintStatic()
    }
  }, [wordsKey, words.length, interval, sweep, jitter, direction, scatter])

  return (
    <span className={`${styles.wrap} ${className ?? ''}`}>
      {/* invisible copies of every word, only used to measure widths */}
      <span ref={measureRef} className={styles.measure} aria-hidden>
        {words.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </span>

      <span ref={boxRef} className={styles.box} style={{ width, textAlign: align }}>
        <span className={styles.live} aria-live="polite">
          {words[index]}
        </span>
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden />
      </span>
    </span>
  )
}

export default memo(PixelText)