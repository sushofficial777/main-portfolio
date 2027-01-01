'use client'

import { useEffect } from 'react'
import 'locomotive-scroll/dist/locomotive-scroll.css'

export default function SmoothScroll() {
  useEffect(() => {
    let cancelled = false
    let scroll: { destroy: () => void } | undefined

    ;(async () => {
      const { default: LocomotiveScroll } = await import('locomotive-scroll')
      if (cancelled) return

      scroll = new LocomotiveScroll({
        lenisOptions: {
          lerp: 0.15,
          smoothWheel: true,
        },
        scrollCallback: () => {
          window.dispatchEvent(new Event('locomotive-scroll'))
        },
      })
    })()

    return () => {
      cancelled = true
      scroll?.destroy()
    }
  }, [])

  return null
}
