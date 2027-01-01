'use client'

import dynamic from 'next/dynamic'
import { socials, freelance, } from '@/lib/socials'
import pixelIcons from './pixel_cursor/icons'
import PixelIconLoop from './PixelIconLoop'

// Konva needs the browser, so skip it on the server
const PixelIcon = dynamic(() => import('@/components/pixel_cursor/pixelIcons'), { ssr: false })

const SIZE = 36 // default icon size in px
const PIXEL = 2 // size of each pixel block
type Social = { name: string; href: string; svg: string; size?: number }
function Group({ items, label }: { items: Social[]; label: string }) {
  return (
    <div className="flex lg:gap-2" role="group" aria-label={label}>
      {items.map(({ name, href, svg, size = SIZE }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={name}
          title={name}
          className="grid size-11 place-items-center text-[#ededed] no-underline opacity-100 transition-[opacity,transform,translate] duration-200 ease-[steps(3)] hover:-translate-y-1 hover:opacity-100 focus-visible:-translate-y-1 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ededed]"
        >
          {svg ? (
            <span className="block" style={{ width: size, height: size, color: '#ffffff' }} aria-hidden>
              <PixelIcon svg={svg} grid={size / PIXEL} />
            </span>
          ) : (
            <span className="text-sm font-bold uppercase" aria-hidden>
              {name.slice(0, 2)}
            </span>
          )}
        </a>
      ))}
    </div>
  )
}

export default function PixelSocials() {
  return (
    // keep "c-socials": ConnectRibbon uses it for the reveal and scroll animation
    <nav
      aria-label="Profiles"
      className="c-socials absolute bottom-[calc(60*var(--px))] left-1/2 flex w-max -translate-x-1/2 items-center gap-2 py-1 lg:bottom-[calc(48*var(--px))] lg:gap-4 [@media(max-width:1023px)_and_(max-height:560px)]:bottom-3"
    >
      <Group items={socials} label="Social" />
      <PixelIconLoop color="#959595" size={36} grid={12} interval={200} />
      <Group items={freelance} label="Freelance" />
    </nav>
  )
}