'use client'

import PixelText from '@/components/PixelText/PixelText'

export default function HeroTitle() {
  return (
    <PixelText
    words={['<engage/>', '<inspire/>', '<scale/>', '<deliver/>']}
      grid={180}
      interval={2600}
      scatter={1}
    />
  )
}
