'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import gsap from 'gsap'
import PixelText from '@/components/PixelText/PixelText'
import { pixelIcons } from '@/components/pixel_cursor/icons'

const PixelIcon = dynamic(() => import('@/components/pixel_cursor/pixelIcons'), { ssr: false })

type Project = {
  title: string
  category: string
  year: string
  description: string
  link?: string
  images: string[]
}

// put your screenshots in /public/projects/<slug>-1.jpg, -2.jpg, -3.jpg
const shots = (slug: string): [string, string, string] => [
  `/projects/${slug}-1.jpg`,
  `/projects/${slug}-2.jpg`,
  `/projects/${slug}-3.jpg`,
]

// replace with your real projects
const projects: Project[] = [
  {
    title: 'Mahir Invest',
    category: 'Web app',
    year: '2026',
    description:
      'Designed and built from scratch — MAHIR Invest is a modern investment platform showcasing its mobile apps and subscription services, powered by Next.js and Tailwind CSS.',
    link: 'https://www.mahirinvest.com/',
    images: [
      '/images/projects/mahir_1.png',
      '/images/projects/mahir_2.png',
      '/images/projects/mahir_3.png',
    ],
  },
  {
    title: 'MIA App',
    category: 'Mobile app',
    year: '2026',
    description:
      'Designed and built Cross-platform mobile app for Crocs, powered by React Native and TypeScript.',
    link: 'https://www.mahirinvest.com/',
    images: [
      '/images/projects/mia_app_1.mp4',
      '/images/projects/mia_app_2.png',
      '/images/projects/mia_app_3.png',
    ],
  },
  {
    title: 'IslandFlow',
    category: 'Mobile app',
    year: '2026',
    description:
      'IslandFlow is a SwiftUI focus app: journeys live on the Dynamic Island and Lock Screen, tasks stay separate, and on-device AI simplifies overwhelm to one next step. OLED black + emerald. Built with ActivityKit, WidgetKit, and AI-assisted design/dev loops.',
    images: [
      '/images/projects/islandflow_1.jpg',
      '/images/projects/islandflow_2.mp4',
      '/images/projects/islandflow_3.png',
    ],
  },
  {
    title: 'Cozyfits',
    category: 'Mobile app',
    year: '2026',
    description:
      'Cozyfits is a SwiftUI luxury drops shop for shoes, hoodies & outfits — dark glass UI, product theater, and a full cart / wishlist / bag flow. Designed and built with AI-assisted design and shipping loops.',
    images: [
      '/images/projects/cozyfits_1.jpg',
      '/images/projects/cozyfits_2.mp4',
      '/images/projects/cozyfits_3.png',
    ],
  },
  {
    title: 'EdgeEco',
    category: 'Mobile app',
    year: '2026',
    description:
      'Designed and built EdgeEco, a local-first smart home energy app that keeps device control on the home hub, shifts peak loads, and bridges Matter, Zigbee, and Z-Wave devices with cloud fallback on standby.',
    images: [
      '/images/projects/edgeeco_1.jpg',
      '/images/projects/edgeeco_1.mp4',
      '/images/projects/edgeeco_3.png',
    ],
  },
  {
    title: 'OmniRing',
    category: 'Mobile app',
    year: '2026',
    description:
      'OmniRing is a privacy-first smart ring companion app that presents sleep, heart, and recovery data in a calm, clear UI, with no noisy gamification. Built with React Native and Expo, it features biometric login, BLE ring pairing, a Journey dashboard, on-demand heart and SpO2 scans, a wellness Coach chat, and secure, optional sharing with a doctor.',
    images: [
      '/images/projects/omniring_1.jpg',
      '/images/projects/omniring_2.png',
      '/images/projects/omniring_3.png',
    ],
  },
  {
    title: 'OmniStore AI',
    category: 'Mobile app',
    year: '2026',
    description:
      'Designed and developed OmniStore AI, an AI-powered spatial inventory app that transforms how users organize and locate their belongings. Combining 3D room mapping, voice-assisted AI search, and real-time spatial visualization, the app delivers an intuitive way to find anything in your physical space.',
    images: [
      '/images/projects/omnistore_1.mp4',
      '/images/projects/omnistore_2.jpg',
      '/images/projects/omnistore_3.jpg',
    ],
  },
  
  {
    title: 'RCB Events',
    category: 'Platform',
    year: '2026',
    description:
      'Designed and built a full-stack event management platform for RCB Hotels, covering event creation, seating layouts, guest bookings, ticketing, and real-time check-in across an admin dashboard, guest app, and ticket scanner.',
    images: [
      '/images/projects/rcb_1.jpg',
      '/images/projects/rcb_2.jpg',
      '/images/projects/rcb_3.jpg',
    ],
  },
 

  {
    title: 'Gumazing Store',
    category: 'Web app',
    year: '2025',
    description:
      'Designed and built from scratch — Gumazing Store is a modern e-commerce platform showcasing its products for the children and services, powered by Next.js and Tailwind CSS. and shopify integration',
    link: 'https://www.gumazingstore.com/',
    images: [
      '/images/projects/gumazing_store_1.png',
      '/images/projects/gumazing_store_2.png',
      '/images/projects/gumazing_store_3.png',
     
    ],
  },
  {
    title: 'Creed Staffing',
    category: 'Web app',
    year: '2026',
    description:
      'Designed and built from scratch — Creed Staffing is a modern staffing platform showcasing its mobile apps and subscription services, powered by Next.js and Tailwind CSS.',
    link: 'https://www.creedstaffing.com/',
    images: [
      '/images/projects/staffing_1.png',
      '/images/projects/staffing_3.png',
      '/images/projects/staffing_2.png',
     
    ],
  },
  {
    title: 'Creed Infotech',
    category: 'Web app',
    year: '2022',
    description: 'Designed and built from scratch — Creed Infotech is a modern Parent Organization for the group of projects, powered by Next.js and Tailwind CSS.',
    link: 'https://creedinfotech.com/',
    images: [
      '/images/projects/creed_1.png',
      '/images/projects/creed_2.png',
      '/images/projects/creed_3.png',
    ],
  },
  {
    title: 'Parents Arena',
    category: 'Web app',
    year: '2023',
    description: 'Designed and built from scratch — Parents Arena is a Platform for the group of projects, powered by Next.js and Tailwind CSS.',
    link: 'https://parentsarena.com/',
    images: [
      '/images/projects/arena_1.png',
      '/images/projects/arena_2.png',
      '/images/projects/arena_3.png',
    ],
  },
  {
    title: 'Virtual EduCare',
    category: 'Design system',
    year: '2025',
    description: 'Designed and built from scratch — Virtual EduCare is a Platform for the group of projects, powered by Next.js and Tailwind CSS.',
    link: 'https://virtualeducare.com/',
    images: [
      '/images/projects/educare_1.png',
      '/images/projects/educare_2.png',
      '/images/projects/educare_3.png',
    ],
  },
  {
    title: 'Manla Greens',
    category: 'Web app',
    year: '2025',
    description: 'Designed and built from scratch — Manla Greens is a Hotel Booking Platform for the group of projects, powered by Next.js and Tailwind CSS.',
    link: 'https://manlagreens.com/',
    images: [
      '/images/projects/manla_1.png',
      '/images/projects/manla_2.png',
      '/images/projects/manla_3.png',
    ],
  },
  
]

const titleWords = projects.map((p) => [p.title])

// download + decode a project's images before it opens, so opening never stalls
const ready = new Set<number>()
const preload = (i: number) => {
  if (ready.has(i)) return
  ready.add(i)
  projects[i].images.forEach((src) => {
    if (src.endsWith('.mp4')) return
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    img.decode?.().catch(() => {})
  })
}

const FG = '#ededed'
const INK = '#121212' // text colour on the white hover

// pixel rows across the title height: higher = finer pixels, more readable (try 16–30)
const TITLE_ROWS = 14

export default function Projects() {
  const [open, setOpen] = useState<number | null>(null)
  const [hot, setHot] = useState<number | null>(null)
  const [iconIndex, setIconIndex] = useState(0)
  const panels = useRef<(HTMLDivElement | null)[]>([])
  const fills = useRef<(HTMLSpanElement | null)[]>([])
  const prev = useRef<number | null>(null)
  const hovered = useRef<number | null>(null)

  const fillEase = { duration: 0.4, ease: 'power3.out', overwrite: true } as const

  useEffect(() => {
    const id = window.setInterval(() => {
      setIconIndex((i) => (i + 1) % pixelIcons.length)
    }, 2000)
    return () => window.clearInterval(id)
  }, [])

  const showFill = (i: number) => {
    gsap.to(fills.current[i], { clipPath: 'inset(0% 0% 0% 0%)', ...fillEase })
  }
  const hideFill = (i: number) => {
    gsap.to(fills.current[i], { clipPath: 'inset(100% 0% 0% 0%)', ...fillEase })
  }

  // open / close animation
  useLayoutEffect(() => {
    const k = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1
    const last = prev.current
    prev.current = open

    if (last !== null && last !== open) {
      const p = panels.current[last]
      if (p) gsap.to(p, { height: 0, duration: 0.5 * k, ease: 'power3.inOut', overwrite: true })
      if (hovered.current !== last) {
        hideFill(last)
        setHot((h) => (h === last ? null : h))
      }
    }
    if (open !== null) {
      showFill(open)
      setHot(open)
    }
    if (open === null) return
    const p = panels.current[open]
    if (!p) return

    preload(open) // in case it was opened by keyboard, without a hover

    const tl = gsap.timeline()
    tl.fromTo(
      p,
      { height: 0 },
      { height: 'auto', duration: 0.5 * k, ease: 'power3.inOut', overwrite: true }
    )
    // text + images only move with transform/opacity → runs on the GPU, no repaint
    tl.fromTo(
      p.querySelectorAll('[data-reveal]'),
      { y: 12, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.45 * k, stagger: 0.05 * k, ease: 'power2.out', force3D: true },
      0.12 * k
    )
    tl.fromTo(
      p.querySelectorAll('[data-img]'),
      { y: 24, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.6 * k,
        stagger: 0.07 * k,
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform', // drop the GPU layer once done
      },
      0.2 * k
    )
    return () => {
      tl.kill()
    }
  }, [open])

  // hover: white fills the row from the bottom
  const enter = (i: number) => {
    hovered.current = i
    preload(i) // start loading while the mouse is still on the row
    setHot(i)
    showFill(i)
  }
  const leave = (i: number) => {
    if (hovered.current === i) hovered.current = null
    if (open === i) return // keep the white fill on the open row
    setHot((h) => (h === i ? null : h))
    hideFill(i)
  }

  return (
    <section className="relative z-10  px-[clamp(20px,4vw,56px)] py-[clamp(64px,10vw,2px)] font-mono text-[#ededed]">
      <header className="flex items-center justify-between pb-4 text-[11px] uppercase tracking-[0.2em] text-[#6b6b6b]">
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-block -mt-2.5 h-[clamp(22px,2.6vw,36px)] w-[clamp(22px,2.6vw,36px)] shrink-0 text-[#6b6b6b]" aria-hidden>
            <PixelIcon svg={pixelIcons[iconIndex]} grid={12} />
          </span>
          <span className="font-[family-name:var(--font-newsreader)] text-[clamp(22px,2.6vw,36px)] font-normal normal-case leading-none tracking-[0.01em]">
            Selected work
          </span>
        </span>
        <span>({String(projects.length).padStart(2, '0')})</span>
      </header>

      <div className="border-b border-[#232323]">
        {projects.map((p, i) => {
          const isOpen = open === i
          const isHot = hot === i || isOpen
          const ink = isHot ? INK : FG
          const mute = isHot ? 'text-[#121212]' : 'text-[#6b6b6b]'
          return (
            <article key={p.title} className="border-t border-[#232323]">
              <button
                type="button"
                className={`relative isolate box-border grid h-20 w-full cursor-pointer grid-cols-[32px_minmax(0,1fr)_140px_48px_32px] items-center justify-items-center gap-4 transition-all duration-300 text-center focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-[#ededed] max-[720px]:grid-cols-[24px_minmax(0,1fr)_24px] ${isOpen ? 'px-2.5' : 'px-0 hover:px-2.5'}`}
                style={{ color: ink }}
                aria-expanded={isOpen}
                aria-controls={`project-${i}`}
                onMouseEnter={() => enter(i)}
                onFocus={() => preload(i)}
                onMouseLeave={() => leave(i)}
                onClick={() => setOpen((o) => (o === i ? null : i))}
              >
                <span
                  ref={(el) => {
                    fills.current[i] = el
                  }}
                  className="absolute inset-0 -z-10 bg-[#ededed] will-change-[clip-path] [clip-path:inset(100%_0_0_0)]"
                  aria-hidden
                />
                <span className={`flex h-full w-full items-center justify-start text-[10px] uppercase tracking-[0.18em] ${mute}`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex h-full w-full min-w-0 items-center justify-start justify-self-stretch text-left text-[clamp(14px,1.3vw,18px)] font-bold uppercase leading-none tracking-[0.02em]">
                  <PixelText words={titleWords[i]} rows={TITLE_ROWS} color={ink} align="left" />
                </span>
                <span className={`flex h-full items-center justify-center text-[10px] uppercase tracking-[0.18em] max-[720px]:hidden ${mute}`}>
                  {p.category}
                </span>
                <span className={`flex h-full items-center justify-center text-[10px] uppercase tracking-[0.18em] max-[720px]:hidden ${mute}`}>
                  {p.year}
                </span>
                <span className="flex h-full w-full items-center justify-end" aria-hidden>
                  <span className={`relative flex items-center justify-center ${isOpen ? 'h-[13px] w-[13px]' : 'h-[9px] w-[9px]'}`}>
                    <span
                      className={`relative h-[9px] w-[9px] transition-transform duration-300 ease-[steps(3)] ${isOpen ? 'rotate-45' : ''}`}
                    >
                      <span className="absolute inset-x-0 top-1 h-px bg-current" />
                      <span className="absolute inset-y-0 left-1 w-px bg-current" />
                    </span>
                  </span>
                </span>
              </button>

              <div
                id={`project-${i}`}
                role="region"
                aria-label={p.title}
                className="h-0 overflow-hidden"
                ref={(el) => {
                  panels.current[i] = el
                }}
              >
                <div className="px-2.5 pb-8 pt-4">

                  <p
                    className="m-0 max-w-[40em] font-sans text-[clamp(15px,1.3vw,19px)] leading-[1.45] tracking-[-0.01em] text-[#ededed]"
                    data-reveal
                  >
                    {p.description}
                  </p>

                  {p.link && (
                    <a
                      className="mt-3.5 inline-block text-[11px] text-[#ededed] underline underline-offset-4 hover:decoration-2"
                      href={p.link}
                      target="_blank"
                      rel="noreferrer"
                      data-reveal
                    >
                      See website ↗
                    </a>
                  )}

                  <div className="mt-6 grid grid-cols-3 gap-2 max-[720px]:grid-cols-1">
                    {p.images.map((src, j) => (
                      <div
                        key={src}
                        className="group  overflow-hidden bg-[#1c1c1c]"
                        data-img
                      >
                        {src.endsWith('.mp4') ? (
                          <video
                            src={src}
                            muted
                            loop
                            playsInline
                            autoPlay
                            preload="metadata"
                            aria-label={`${p.title} screen ${j + 1}`}
                            className="block h-full w-full object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.03]"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={src}
                            alt={`${p.title} screen ${j + 1}`}
                            loading="lazy" // page load stays light; hover preload fills the cache
                            decoding="async"
                            width={1600}
                            height={1000}
                            className="block h-full w-full object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.03]"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
