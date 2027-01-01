'use client'

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import styles from './page.module.css'

// Konva needs the browser (canvas), so load it on the client only
const PixelIcon = dynamic(() => import('./pixelIcons'), { ssr: false })

// An icon can be a React element (<MyIcon />, <svg>...</svg>)
// or a raw SVG string ('<svg ...>...</svg>')
type Icon = ReactNode | string

const VISIBLE_MS = 300 // how long block + icon stay visible

// Fisher–Yates shuffle (returns a new array)
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function Block({
  getIcon,
  pixelGrid,
}: {
  getIcon: () => Icon
  pixelGrid: number
}) {
  const [icon, setIcon] = useState<Icon>(null)
  const [active, setActive] = useState(false)
  const timeout = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timeout.current), [])

  const handleEnter = () => {
    setIcon(getIcon())
    setActive(true)

    // restart the timer if the mouse comes back before it ends
    window.clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => setActive(false), VISIBLE_MS)
  }

  return (
    <div
      className={`${styles.block} ${active ? styles.active : ''}`}
      onMouseEnter={handleEnter}
    >
      {icon != null &&
        (typeof icon === 'string' ? (
          // SVG strings get pixelated with Konva (only mounted while visible)
          <span className={styles.icon}>
            {active && <PixelIcon svg={icon} grid={pixelGrid} />}
          </span>
        ) : (
          <span className={styles.icon}>{icon}</span>
        ))}
    </div>
  )
}

const NO_ICONS: Icon[] = []

export default function PixelCursor({
  icons = NO_ICONS,
  pixelGrid = 16, // pixels across each icon: 12 = chunkier, 16 = readable, 20+ = detailed
}: {
  icons?: Icon[]
  pixelGrid?: number
}) {
  const [windowWidth, setWindowWidth] = useState(0)
  const [windowHeight, setWindowHeight] = useState(0)

  useEffect(() => {
    const updateSize = () => {
      setWindowWidth(window.innerWidth)
      setWindowHeight(window.innerHeight)
    }

    updateSize()
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  // Shared "deck" of icons: every icon shows once before any repeats,
  // and a new round never starts with the icon that was just shown.
  const deck = useRef<Icon[]>([])
  const last = useRef<Icon>(null)

  const getIcon = useCallback((): Icon => {
    if (!icons.length) return null
    if (icons.length === 1) return icons[0]

    if (!deck.current.length) {
      let fresh = shuffle(icons)
      if (fresh[fresh.length - 1] === last.current) {
        // move the repeated icon away from the next draw
        fresh = [fresh[fresh.length - 1], ...fresh.slice(0, -1)]
      }
      deck.current = fresh
    }

    const next = deck.current.pop()!
    last.current = next
    return next
  }, [icons])

  // reset the deck if a new icons array is passed in
  useEffect(() => {
    deck.current = []
  }, [icons])

  const blockSize = windowWidth * 0.05
  const nbOfBlocks = blockSize ? Math.ceil(windowHeight / blockSize) : 0

  return (
    <div className={styles.container}>
      <div className={styles.body}>
        {/* <p>We specialize in turning space into complexe shapes</p> */}
      </div>
      <div className={styles.grid}>
        {windowWidth > 0 &&
          [...Array(20).keys()].map((col) => (
            <div key={col} className={styles.column}>
              {[...Array(nbOfBlocks).keys()].map((row) => (
                <Block key={row} getIcon={getIcon} pixelGrid={pixelGrid} />
              ))}
            </div>
          ))}
      </div>
    </div>
  )
}