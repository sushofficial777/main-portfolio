'use client'

import { useEffect, useRef, useState } from 'react'
import HeroTitle from '@/components/home/hero-title'
import Nav from '@/components/home/nav'
import PixelCursor from '@/components/pixel_cursor/page'
import { stackIcons } from '@/components/pixel_cursor/stackIcons'
import PixelTree from "@/components/PixelTree";
export default function Hero() {
    const hero = useRef<HTMLElement>(null)
    const tree = useRef<HTMLDivElement>(null)
    const [opacity, setOpacity] = useState(1)
    const [overTree, setOverTree] = useState(false)

    useEffect(() => {
        const el = hero.current
        if (!el) return

        const paint = () => {
            const next = el.nextElementSibling
            const vh = window.innerHeight || el.offsetHeight
            const cover = next
                ? Math.max(0, (vh - next.getBoundingClientRect().top) / vh)
                : Math.max(0, window.scrollY / vh)
            const start = 0.2
            const end = 0.4
            const nextOpacity = cover <= start ? 1 : cover >= end ? 0 : 1 - (cover - start) / (end - start)
            setOpacity(nextOpacity)
        }

        paint()
        window.addEventListener('scroll', paint, { passive: true })
        window.addEventListener('locomotive-scroll', paint)
        window.addEventListener('resize', paint)
        return () => {
            window.removeEventListener('scroll', paint)
            window.removeEventListener('locomotive-scroll', paint)
            window.removeEventListener('resize', paint)
        }
    }, [])

    useEffect(() => {
        const sync = (e: PointerEvent) => {
            const box = tree.current?.getBoundingClientRect()
            if (!box) return
            const next =
                e.clientX >= box.left &&
                e.clientX <= box.right &&
                e.clientY >= box.top &&
                e.clientY <= box.bottom
            setOverTree((prev) => (prev === next ? prev : next))
        }
        const clear = () => setOverTree(false)
        window.addEventListener('pointermove', sync, { passive: true })
        window.addEventListener('pointerdown', sync, { passive: true })
        document.documentElement.addEventListener('pointerleave', clear)
        return () => {
            window.removeEventListener('pointermove', sync)
            window.removeEventListener('pointerdown', sync)
            document.documentElement.removeEventListener('pointerleave', clear)
        }
    }, [])

    const hidden = opacity <= 0

    return (
        <section
            ref={hero}
            className="sticky top-0 z-0 box-border flex h-svh min-h-svh flex-col justify-end overflow-hidden bg-[#121212] p-[clamp(20px,4vw,56px)] font-mono text-[#ededed]"
            style={{ opacity, visibility: hidden ? 'hidden' : 'visible' }}
            aria-hidden={hidden}
        >
            <Nav />
            <div
                className="absolute inset-0"
                style={{ opacity: overTree ? 0 : 1 }}
            >
                <PixelCursor icons={stackIcons} pixelGrid={16} />
            </div>

            <div
                ref={tree}
                className="pointer-events-none absolute top-1/2 z-[6] w-[min(52vw,740px)] -translate-y-1/2 right-[-60px] max-xl:left-1/2 max-xl:right-auto max-xl:w-[min(78vw,560px)] max-xl:-translate-x-1/2"
            >
                <PixelTree pixelSize={5} />
            </div>

            <div className="pointer-events-none relative z-[5] w-full mix-blend-difference">
                <p className="mb-[clamp(12px,1.6vw,24px)] flex items-baseline gap-2.5 font-[family-name:var(--font-newsreader)] text-[clamp(22px,2.6vw,36px)] font-normal leading-none tracking-[0.01em] text-[#ededed]">
                    <span className="h-1.5 w-1.5 bg-[#4ade80] animate-[blink_1.6s_steps(1)_infinite] motion-reduce:animate-none" />
                    {/* <span className="font-[family-name:var(--font-great-vibes)]  leading-[0.7] tracking-normal">I</span> */}
                    <span>I design &amp; build products that</span>
                </p>

                <h1 className="m-0 text-[clamp(56px,10vw,168px)] font-bold uppercase leading-none tracking-[-0.04em]">
                    {/* brackets live inside the word → the tag always hugs the text, no gaps */}
                    <HeroTitle />
                </h1>

                {/* <div className="mt-[clamp(20px,2.4vw,36px)] flex justify-between gap-4 border-t border-[#232323] pt-4 text-[11px] uppercase tracking-[0.2em] text-[#6b6b6b]">
          <span>Mobile · Web · Systems</span>
          <span className="max-[640px]:hidden">Open for projects</span>
          <span>Scroll ↓</span>
        </div> */}
            </div>
        </section>
    )
}
