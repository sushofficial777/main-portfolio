import ColoredCards from '@/components/colored-cards'
import Hero from '@/components/home/hero'
import Projects from '@/components/projects/Projects'

export default function Home() {
  return (
    <main className="flex min-h-full flex-1 flex-col bg-[#121212] text-[#ededed]">
      <Hero />
      <Projects />
    </main>
  )
}
