'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { pixelIcons } from '@/components/pixel_cursor/icons'
import styles from './PixelLoader.module.css'

const PixelIcon = dynamic(() => import('@/components/pixel_cursor/pixelIcons'), { ssr: false })

type Props = {
  color?: string // block colour
  cell?: number // block size in px (bigger = chunkier)
  stair?: number // columns per stair step (bigger = wider steps)
  step?: number // ms between stair steps (lower = faster wipe)
  minTime?: number // keep the loader at least this long (ms), so it never just flashes
}

const COUNT_COLOR = '#121212'

function counterLayout(w: number, h: number) {
  const px = Math.max(6, Math.round(Math.min(w, h) / 42))
  const gap = px
  const dw = 5 * px
  const dh = 7 * px
  const totalW = 3 * dw + 2 * gap
  const iconSize = dh
  const iconGap = px * 2
  const groupW = iconSize + iconGap + totalW
  const groupX = Math.round((w - groupW) / 2)
  const y = Math.round((h - dh) / 2)
  return {
    px,
    gap,
    dw,
    dh,
    iconSize,
    iconLeft: groupX,
    iconTop: y,
    countX: groupX + iconSize + iconGap,
    countY: y,
  }
}

// 5×7 pixel digits, drawn as chunky blocks in the centre of the overlay
const DIGITS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
}

/**
 * Full-screen pixel loader.
 * Covers the page until it (and its fonts) has loaded, then the blocks clear
 * row by row from the top, in stair steps across the screen.
 * One canvas, one fill per frame → very light.
 */
export default function PixelLoader({
  color = '#272727',
  cell = 48,
  stair = 2,
  step = 45,
  minTime = 900,
}: Props) {
  const [done, setDone] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [count, setCount] = useState(0)
  const [iconIndex, setIconIndex] = useState(0)
  const [iconBox, setIconBox] = useState({ size: 90, left: 0, top: 0 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const countRef = useRef(0)
  const leavingRef = useRef(false)
  const paintRef = useRef<(t: number) => void>(() => {})
  countRef.current = count
  leavingRef.current = leaving

  useEffect(() => {
    const id = window.setInterval(() => {
      setIconIndex((i) => (i + 1) % pixelIcons.length)
    }, 200)
    return () => window.clearInterval(id)
  }, [])

  // counter: climbs to 99 while loading, then steps up to 100
  const ready = useRef(false)
  useEffect(() => {
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= 100) return 100
        if (ready.current) return Math.min(100, c + 3)
        return Math.min(99, c + Math.max(1, Math.round((99 - c) / 10)))
      })
    }, 40)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!leaving) paintRef.current(-1)
  }, [count, leaving])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const root = document.documentElement
    const prevOverflow = root.style.overflow
    root.style.overflow = 'hidden' // no scrolling behind the loader

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let cancelled = false

    // grid in device pixels, edges rounded so blocks tile with no seams
    const dpr = window.devicePixelRatio || 1
    const w = window.innerWidth
    const h = window.innerHeight
    const W = Math.ceil(w * dpr)
    const H = Math.ceil(h * dpr)
    canvas.width = W
    canvas.height = H
    const cols = Math.ceil(w / cell)
    const rows = Math.ceil(h / cell)
    const xs = Array.from({ length: cols + 1 }, (_, c) => Math.round(Math.min(c * cell, w) * dpr))
    const ys = Array.from({ length: rows + 1 }, (_, r) => Math.round(Math.min(r * cell, h) * dpr))

    // when each block disappears: one step per row, plus one per stair of columns
    const at = (c: number, r: number) => (r + Math.floor(c / stair)) * step
    const total = at(cols - 1, rows - 1) + step

    const layout = counterLayout(w, h)
    setIconBox({ size: layout.iconSize, left: layout.iconLeft, top: layout.iconTop })

    const drawCount = () => {
      if (leavingRef.current) return
      const label = String(Math.floor(countRef.current)).padStart(3, '0')
      const { px, gap, dw, countX, countY } = layout
      let x = countX
      const y = countY

      ctx.fillStyle = COUNT_COLOR
      ctx.beginPath()
      for (const ch of label) {
        const glyph = DIGITS[ch]
        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 5; c++) {
            if (glyph[r][c] === '1') {
              ctx.rect(
                Math.round((x + c * px) * dpr),
                Math.round((y + r * px) * dpr),
                Math.round(px * dpr),
                Math.round(px * dpr)
              )
            }
          }
        }
        x += dw + gap
      }
      ctx.fill()
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = color
      ctx.beginPath()
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (t < at(c, r)) ctx.rect(xs[c], ys[r], xs[c + 1] - xs[c], ys[r + 1] - ys[r])
        }
      }
      ctx.fill()
      drawCount()
    }
    paintRef.current = draw
    draw(-1) // fully covered

    const finish = () => {
      root.style.overflow = prevOverflow
      setDone(true)
    }

    const reveal = () => {
      if (cancelled) return
      setLeaving(true)
      if (reduce) {
        window.setTimeout(finish, 300) // CSS fade only
        return
      }
      const start = performance.now()
      const tick = (now: number) => {
        const t = now - start
        draw(t)
        if (t >= total) return finish()
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    // wait for: the page, the fonts, and the minimum time
    const loaded = new Promise<void>((res) => {
      if (document.readyState === 'complete') res()
      else window.addEventListener('load', () => res(), { once: true })
    })
    const fonts = document.fonts?.ready ?? Promise.resolve()
    const min = new Promise<void>((res) => window.setTimeout(res, minTime))

    Promise.all([loaded, fonts, min]).then(() => {
      ready.current = true
      const waitForHundred = () => {
        if (cancelled) return
        if (countRef.current >= 100) {
          window.setTimeout(reveal, 180)
          return
        }
        window.setTimeout(waitForHundred, 40)
      }
      waitForHundred()
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      root.style.overflow = prevOverflow
    }
  }, [color, cell, stair, step, minTime])

  if (done) return null

  return (
    <div
      className={styles.loader}
      data-leaving={leaving}
      style={{ background: leaving ? 'transparent' : '#121212' }}
      aria-hidden
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      {!leaving && (
        <span
          className={styles.icon}
          style={{
            width: iconBox.size,
            height: iconBox.size,
            left: iconBox.left,
            top: iconBox.top,
            color: COUNT_COLOR,
          }}
          aria-hidden
        >
          <PixelIcon key={iconBox.size} svg={pixelIcons[iconIndex]} grid={12} />
        </span>
      )}
    </div>
  )
}
