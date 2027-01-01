import type { Metadata } from 'next'
import ConnectRibbon from '@/components/contact/ConnectRibbon'
import Nav from '@/components/home/nav'

const contactTitle = 'Contact — Sushil Kumar'
const contactDescription =
  'Get in touch with Sushil Kumar for design and full stack product work.'

export const metadata: Metadata = {
  title: 'Contact',
  description: contactDescription,
  openGraph: {
    type: 'website',
    siteName: 'Sushil Kumar',
    title: contactTitle,
    description: contactDescription,
    images: [
      {
        url: '/android-chrome-512x512.png',
        width: 512,
        height: 512,
        alt: 'Sushil Kumar',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: contactTitle,
    description: contactDescription,
    images: ['/android-chrome-512x512.png'],
  },
}

export default function ContactPage() {
  return (
    <main className="relative flex min-h-full flex-1 flex-col bg-[#121212] text-[#ededed]">
      <Nav />
      <ConnectRibbon />
    </main>
  )
}
