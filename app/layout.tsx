import '@/frontend/styles/globals.css'
import '@/frontend/styles/shell.css'
import { GeistSans } from 'geist/font/sans'
import type { Metadata } from 'next'
import { origin } from '@/backend/seo'
import { getSite } from '@/backend/cms'
import { marketingDocument } from '@/backend/marketing'
import { googleConnection } from '@/backend/google-oauth'
import Analytics from '@/frontend/components/Analytics'
import { CampaignSource } from '@/frontend/components/campaignSource'
import { SiteShell } from '@/frontend/components/SiteContext'
import Header from '@/frontend/components/Header'
import { Motion } from '@/frontend/components/Motion'
import { Footer } from '@/frontend/components/Footer'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSite()
  return {
    metadataBase: origin,
    title: { default: name, template: '%s | ' + name },
    robots: process.env.SITE_URL ? undefined : { index: false, follow: false },
  }
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [site, { value: { measurementId, mode, containerId, tracking, verification } }] = await Promise.all([getSite(), marketingDocument()])
  const enabled = tracking && (await googleConnection()).connected
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': new URL('/#organization', origin).href,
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
      addressCountry: site.country,
    },
  }
  return (
    <html lang="en" className={GeistSans.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {verification && <meta name="google-site-verification" content={verification} />}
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
        <SiteShell
          site={site}
          header={<Header />}
          footer={
            <>
              <Footer site={site} analyticsEnabled={enabled} />
              <CampaignSource />
              {enabled && <Analytics measurementId={mode === 'ga4' ? measurementId : ''} containerId={mode === 'gtm' ? containerId : ''} />}
              <Motion />
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(org).replace(/</g, '\\u003c') }}
              />
            </>
          }
        >
          {children}
        </SiteShell>
      </body>
    </html>
  )
}
