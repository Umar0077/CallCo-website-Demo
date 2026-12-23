import Link from 'next/link'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import type { Site } from '@/shared/content'
import { brandName, nav, emailLink, phoneLink, whatsapp } from '@/shared/public-site'
import { Logo } from './ui'
import { PauseControl } from './Motion'
import { AnalyticsSettings } from './Analytics'
import styles from './footer.module.css'

export function SocialLinks({ socials, brand }: { socials: Site['socials']; brand: string }) {
  return (
    <div className={`socials ${styles.socials}`}>
      {Object.entries(socials).map(([name, href]) => (
        <a key={name} href={href} rel="noopener noreferrer" target="_blank" aria-label={`${brand} on ${name} (opens in a new tab)`}>
          {name}
          <ArrowUpRight size={15} />
        </a>
      ))}
    </div>
  )
}
export function Footer({ site, analyticsEnabled }: { site: Site; analyticsEnabled: boolean }) {
  const brand = brandName(site)
  return (
    <footer className={styles.footer}>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Logo name={site.name} full />
            <p>{site.city}, {site.country} · Est. {site.founded}</p>
            <Link href="/about#life-at-callco">Team moments <ArrowUpRight size={15} /></Link>
          </div>
          <div>
            <h2>Explore</h2>
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </div>
          <div>
            <h2>Services</h2>
            {site.services.map((s, i) => (
              <Link key={s.title} href={'/services#service-' + i}>
                {s.title}
              </Link>
            ))}
          </div>
          <div>
            <h2>Get in touch</h2>
            <Link href="/contact#inquiry">Business enquiries</Link>
            <a href={phoneLink(site.phones[0])}>{site.phones[0]}</a>
            <a href={whatsapp(site.phones[0])}>
              WhatsApp <ArrowUpRight size={15} />
            </a>
            <a href={emailLink(site.email)}><span><span className="sr-only">Recruitment email </span>{site.email}</span></a>
            <p>{site.address}</p>
          </div>
        </div>
        <div className="flex justify-between items-center gap-4">
          <SocialLinks socials={site.socials} brand={brand} />
          <a href="#top" aria-label="Back to top" className="icon-button shrink-0">
            <ArrowUp size={20} />
          </a>
        </div>
        <div aria-hidden className="watermark">
          {brand}
        </div>
        <div className="copyright">
          <span>
            © {new Date().getFullYear()} {site.name} · Powered by {site.partner}
          </span>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms and Conditions</Link>
          {analyticsEnabled && <AnalyticsSettings />}
          <PauseControl />
        </div>
      </div>
    </footer>
  )
}
