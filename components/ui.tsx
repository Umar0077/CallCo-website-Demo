import Link from 'next/link'
import Image from 'next/image'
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
export function Logo({ full = false }: { full?: boolean }) {
  return (
    <Link href="/" aria-label="CallCo BPO home" className={full ? 'full-logo' : 'brand'}>
      <span>
        <Image
          src="/callco.png"
          alt="CallCo BPO, powered by Bali Tech"
          width={600}
          height={600}
          sizes={full ? '165px' : '84px'}
        />
      </span>
      {!full && (
        <strong aria-hidden>
          Call<span>Co</span>
        </strong>
      )}
    </Link>
  )
}
export function WaveIcon() {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="24"
      viewBox="0 0 32 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
    >
      {[4, 10, 18, 12, 22, 14, 8, 4].map((v, i) => (
        <path key={i} d={'M' + (2 + i * 4) + ' ' + (12 - v / 2) + 'v' + v} />
      ))}
    </svg>
  )
}
