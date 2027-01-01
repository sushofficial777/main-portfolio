'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { pixelIcons } from '@/components/pixel_cursor/icons'

const PixelIcon = dynamic(() => import('@/components/pixel_cursor/pixelIcons'), { ssr: false })

type Props = {
  size?: number // box size in px
  color?: string // any CSS colour
  grid?: number
  interval?: number // ms between icons
}

export default function PixelIconLoop({ size = 90, color, grid = 12, interval = 200 }: Props) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % pixelIcons.length)
    }, interval)
    return () => window.clearInterval(id)
  }, [interval])

  return (
    <span style={{ display: 'block', width: size, height: size, color }}>
      <PixelIcon key={`${size}-${color}`} svg={pixelIcons[index]} grid={grid} />
    </span>
  )
}