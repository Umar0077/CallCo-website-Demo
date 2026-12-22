'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { emailLink, nav, navCurrent } from '@/shared/public-site'
import { useSite } from './SiteContext'
import { BrandMark } from './BrandMark'
import styles from './MobileMenu.module.css'

function ToggleLines() {
  return (
    <span aria-hidden="true" className={styles.lines}>
      <i />
      <i />
      <i />
    </span>
  )
}

export default function MobileMenu() {
  const site = useSite()
  const path = usePathname()
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    dialog.current?.close()
  }, [path])
  useEffect(() => {
    // The server-rendered toggle is visible before its tap handler is attached.
    setReady(true)
    const desktop = matchMedia('(min-width: 981px)')
    const closeOnDesktop = () => {
      if (desktop.matches) dialog.current?.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  return (
    <>
      <button
        type="button"
        ref={trigger}
        disabled={!ready}
        className={`menu-toggle icon-button ${styles.toggle}`}
        aria-label="Open menu"
        aria-controls={id}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={(event) => {
          // WebKit can open the dialog without first focusing the tapped button.
          event.currentTarget.focus({ preventScroll: true })
          dialog.current?.showModal()
          setOpen(true)
        }}
      >
        <ToggleLines />
      </button>
      <dialog
        id={id}
        className={`menu-panel ${styles.panel}`}
        ref={dialog}
        aria-label="Navigation"
        onClose={() => {
          // A queued close event can arrive after a second tap has reopened the menu.
          if (dialog.current?.open) return
          setOpen(false)
          const focused = document.activeElement
          if (!focused || focused === document.body || dialog.current?.contains(focused)) {
            trigger.current?.focus({ preventScroll: true })
          }
        }}
      >
        <div className={styles.top}>
          <BrandMark compact />
          <button
            type="button"
            className={`icon-button ${styles.toggle}`}
            aria-label="Close menu"
            onClick={() => dialog.current?.close()}
          >
            <ToggleLines />
          </button>
        </div>
        <nav className={styles.links} aria-label="Mobile">
          {nav.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={navCurrent(path, href)}
              onClick={() => dialog.current?.close()}
            >
              <span>{label}</span>
              <ArrowUpRight size={24} aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <a className={styles.email} href={emailLink(site.email)}>
          {site.email}
          <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </dialog>
    </>
  )
}
