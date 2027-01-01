import PixelText from '@/components/PixelText/PixelText'
import Link from 'next/link'
import PixelButton from '../PixelButton'
const Nav = () => {
  return (
    <nav className="absolute top-0 left-0 z-30 flex w-full items-start justify-between px-8 py-6 font-medium uppercase tracking-[0.18em] text-[#b0b0b0]">
      <div className="flex flex-col gap-1.5">
        <Link
          href="/"
          className="text-[12px] tracking-[0.08em] text-[#ededed]"
        >
          <PixelText words={['Sushil Kumar']} align="left" grid={67.4} />
        </Link>
        <p className="m-0 text-[9px] tracking-[0.18em] text-[#b0b0b0]">
          Designer & Full Stack Developer
        </p>
      </div>
      <div className="flex items-center gap-5 text-[9px]">
        {/* <a href="#blog" className="transition-colors hover:text-[#ededed]">
          Blog
        </a> */}
        <Link href="/contact" className="transition-colors hover:text-white">
          Contact
        </Link>
      </div>
    </nav>
  )
}

export default Nav
