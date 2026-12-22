'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import type { Site } from '@/shared/content'

const SiteContext = createContext<Site | null>(null)

export function useSite(): Site {
  const site = useContext(SiteContext)
  if (!site) throw new Error('Missing site content provider')
  return site
}

type SiteShellProps = { site: Site; children: ReactNode; header: ReactNode; footer: ReactNode }

export function SiteShell({ site, children, header, footer }: SiteShellProps) {
  const path = usePathname()
  const admin = path === '/admin' || path.startsWith('/admin/')
  return (
    <SiteContext value={site}>
      {admin ? children : (
        <>
          <a href="#main" className="skip">Skip to content</a>
          {header}
          <main id="main">{children}</main>
          {footer}
        </>
      )}
    </SiteContext>
  )
}
