import Link from 'next/link'
import { BrandMark } from './BrandMark'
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
export function Logo({ name, full = false }: { name: string; full?: boolean }) {
  return (
    <Link href="/" aria-label={name + ' home'} className={full ? 'full-logo' : 'brand'}>
      <BrandMark compact={!full} />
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
