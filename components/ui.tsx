import Link from 'next/link'
import Image from 'next/image'
import wordmark from '@/public/callco.png'
import { ArrowUpRight, ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'

type LinkProps = { href: string; children: ReactNode; secondary?: boolean; className?: string }
export function Action({ href, children, secondary = false, className = '' }: LinkProps) {
  return (
    <Link href={href} className={'action ' + (secondary ? 'secondary ' : '') + className}>
      <span>{children}</span>
      {secondary ? <ArrowRight size={19} /> : <ArrowUpRight size={19} />}
    </Link>
  )
}
export function TextLink({ href, children }: LinkProps) {
  return (
    <Link href={href} className="text-link">
      {children}
      <ArrowUpRight size={18} />
    </Link>
  )
}
export function Label({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>
}
export function BrandMark() {
  return (
    <span className="brand-mark">
      <Image src={wordmark} alt="CallCo by Bali Tech" unoptimized loading="eager" />
    </span>
  )
}

export function Logo({ full = false }: { full?: boolean }) {
  return (
    <Link href="/" aria-label="CallCo BPO home" className={full ? 'full-logo' : 'brand'}>
      <BrandMark />
    </Link>
  )
}
export function WaveIcon() {
  return (
    <span className="voice-meter" aria-hidden="true">
      {[6, 12, 20, 14, 24, 16, 10, 6].map((height, i) => (
        <span key={i} style={{ height }} />
      ))}
    </span>
  )
}
