import './globals.css'
import './shell.css'
import { GeistSans } from 'geist/font/sans'
import type { Metadata } from 'next'
import { origin } from '@/lib/seo'
import { site } from '@/lib/content'
import Header from '@/components/Header'
import { Motion } from '@/components/Motion'
import { Footer } from '@/components/Footer'

export const metadata: Metadata = {
  metadataBase: origin,
  title: { default: 'CallCo BPO', template: '%s | CallCo BPO' },
  icons: { icon: '/callco.png' },
  robots: process.env.SITE_URL ? undefined : { index: false, follow: false },
}
const org = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: site.name,
  logo: new URL('/callco.png', origin).href,
  url: origin.href,
  email: site.email,
  telephone: site.phones[0],
  foundingDate: String(site.founded),
  sameAs: Object.values(site.socials),
  address: {
    '@type': 'PostalAddress',
    streetAddress: site.address,
    addressLocality: site.city,
    addressCountry: 'PK',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              const d = document.documentElement
              if (localStorage.getItem('callco-motion') === 'off') d.setAttribute('data-paused','')
              else if (location.pathname === '/' && !location.hash &&
                !localStorage.getItem('callco-intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                d.setAttribute('data-intro','')
                localStorage.setItem('callco-intro','seen')
                setTimeout(() => d.removeAttribute('data-intro'), 2350)
              }
            } catch {}`,
          }}
        />
      </head>
      <body id="top">
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Motion />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }}
        />
      </body>
    </html>
  )
}
