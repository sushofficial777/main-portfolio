'use client'

import Konva from 'konva'
import { Stage, Layer, Image as KonvaImage } from 'react-konva'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'

type Props = {
  svg: string // raw SVG string (e.g. siReact.svg)
  grid?: number // how many pixels across the icon (lower = chunkier)
  crisp?: boolean // hard pixel edges in one solid color
}

/* ---------- image cache: each SVG+color+size is decoded only once ---------- */

const pending = new Map<string, Promise<HTMLImageElement>>()
const ready = new Map<string, HTMLImageElement>()

const keyOf = (svg: string, color: string, size: number) =>
  `${color}|${size}|${svg}`

function colorizeSvg(svg: string, color: string, size: number) {
  // SVG-as-image rejects duplicate fill attrs, so replace currentColor instead of adding a second fill
  let out = /<svg[^>]*\sfill=/.test(svg)
    ? svg.replace(/fill="[^"]*"/, `fill="${color}"`)
    : svg.replace('<svg', `<svg fill="${color}"`)

  if (!/<svg[^>]*\swidth=/.test(out)) {
    out = out.replace('<svg', `<svg width="${size}" height="${size}"`)
  }

  return out
}

function loadSvg(svg: string, color: string, size: number) {
  const key = keyOf(svg, color, size)
  if (!pending.has(key)) {
    const colored = colorizeSvg(svg, color, size)
    const p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new window.Image()
      img.onload = () => {
        ready.set(key, img)
        resolve(img)
      }
      img.onerror = () => {
        pending.delete(key)
        reject(new Error('Failed to load pixel icon SVG'))
      }
      img.src =
        'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(colored)
    })
    pending.set(key, p)
  }
  return pending.get(key)!
}

/* ---------- crisp filter: after Pixelate, snap each block to on/off ---------- */

const parseRgb = (color: string) =>
  (color.match(/\d+(\.\d+)?/g) ?? ['0', '0', '0']).slice(0, 3).map(Number)

const makeCrisp = (color: string) => {
  const [r, g, b] = parseRgb(color)
  return function (this: Konva.Node, imageData: ImageData) {
    const d = imageData.data
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 110) {
        d[i] = r
        d[i + 1] = g
        d[i + 2] = b
        d[i + 3] = 255
      } else {
        d[i + 3] = 0
      }
    }
  }
}

/* ---------- component ---------- */

export default function PixelIcon({ svg, grid = 16, crisp = true }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const node = useRef<Konva.Image>(null)

  const [size, setSize] = useState(0)
  const [color, setColor] = useState('')
  const [img, setImg] = useState<HTMLImageElement | null>(null)

  // measure the box + read the color coming from --icon-color
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const px = Math.max(1, Math.floor(el.clientWidth / grid))
    setSize(px * grid) // exact multiple of the grid → even pixel blocks
    setColor(getComputedStyle(el).color)
  }, [grid])

  // load the SVG (instant if it was loaded before)
  useLayoutEffect(() => {
    if (!size || !color) return
    const cached = ready.get(keyOf(svg, color, size))
    if (cached) {
      setImg(cached)
      return
    }
    let alive = true
    loadSvg(svg, color, size)
      .then((i) => alive && setImg(i))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [svg, color, size])

  const filters = useMemo(
    () =>
      crisp
        ? [Konva.Filters.Pixelate, makeCrisp(color)]
        : [Konva.Filters.Pixelate],
    [crisp, color]
  )

  // filters only run on a cached node, so re-cache when anything changes
  useLayoutEffect(() => {
    const n = node.current
    if (!n || !img) return
    n.cache({ pixelRatio: 1 })
    n.getLayer()?.batchDraw()
  }, [img, filters, size, grid])

  return (
    <div ref={wrap} style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {size > 0 && (
        <Stage width={size} height={size} listening={false}>
          <Layer imageSmoothingEnabled={false}>
            {img && (
              <KonvaImage
                ref={node}
                image={img}
                width={size}
                height={size}
                filters={filters}
                pixelSize={size / grid}
              />
            )}
          </Layer>
        </Stage>
      )}
    </div>
  )
}