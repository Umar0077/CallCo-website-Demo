'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import { nav, navCurrent } from '@/shared/public-site'
import { useSite } from './SiteContext'
import { Logo, Action } from './ui'
import MobileMenu from './MobileMenu'

// Leave the main document intact for visitors and crawlers without JavaScript.
function NavLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus()
  return <span aria-busy={pending}>{label}</span>
}

export default function Header() {
  const site = useSite()
  const path = usePathname()
  const primary = useRef<HTMLElement>(null)
  const lens = useRef<HTMLSpanElement>(null)
  const gleam = useRef<HTMLSpanElement>(null)
  const threshold = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const marker = threshold.current
    if (!marker) return
    // React only needs to know when the top 40px leave or re-enter the viewport.
    const observer = new IntersectionObserver((entries) => {
      setCompact(!entries[entries.length - 1].isIntersecting)
    })
    observer.observe(marker)
    return () => observer.disconnect()
  }, [])
  // One glass highlight travels between links. Only its transform changes.
  function aim(link: HTMLElement | null) {
    const light = lens.current
    if (!light) return
    if (!link || !link.offsetWidth) {
      light.removeAttribute('data-shown')
      return
    }
    const width = link.offsetWidth
    light.style.transform = `translate3d(${link.offsetLeft + width / 2}px,0,0) scaleX(${width / 100})`
    light.setAttribute('data-shown', '')
  }
  function restore() {
    const list = primary.current
    if (!list) return
    aim(
      list.querySelector<HTMLElement>('a:focus-visible') ??
        list.querySelector<HTMLElement>('a[aria-current]'),
    )
  }
  useLayoutEffect(() => {
    const list = primary.current
    if (!list) return
    restore()
    const observer = new ResizeObserver(restore)
    observer.observe(list)
    return () => observer.disconnect()
  }, [path])

  useEffect(() => {
    const light = gleam.current
    const header = light?.closest('header')
    if (!light || !header) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      x = 0
    function move(e: PointerEvent) {
      if (
        e.pointerType !== 'mouse' ||
        reduce.matches ||
        document.documentElement.hasAttribute('data-paused')
      )
        return
      x = e.clientX - innerWidth / 2
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          light!.style.transform = `translate3d(${x}px,0,0)`
        })
    }
    header.addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      header.removeEventListener('pointermove', move)
    }
  }, [])
  return (
    <>
      <div ref={threshold} className="bar-threshold" aria-hidden="true" />
      <header className={'bar' + (compact ? ' compact' : '')}>
        <div className="bar-glass" aria-hidden="true">
          <span className="bar-gleam" ref={gleam} />
          <span className="bar-sheen" key={path} />
        </div>
        <Logo name={site.name} />
        <nav
          ref={primary}
          aria-label="Primary"
          onPointerLeave={restore}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget))
              aim(e.currentTarget.querySelector('a[aria-current]'))
          }}
        >
          <span aria-hidden="true" className="nav-lens" ref={lens} />
          {nav.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={navCurrent(path, href)}
              onPointerEnter={(e) => aim(e.currentTarget)}
              onFocus={(e) => aim(e.currentTarget)}
            >
              <NavLabel label={label}/>
            </Link>
          ))}
        </nav>
        <Action href="/contact#inquiry">Let’s Talk</Action>
        <MobileMenu />
      </header>
    </>
  )
}
