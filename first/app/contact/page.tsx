import ConnectRibbon from '@/components/contact/ConnectRibbon'
import Nav from '@/components/home/nav'

export default function ContactPage() {
  return (
    <main className="relative flex min-h-full flex-1 flex-col bg-[#121212] text-[#ededed]">
      <Nav />
      <ConnectRibbon />
    </main>
  )
}
