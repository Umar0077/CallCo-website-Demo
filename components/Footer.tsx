import Link from 'next/link'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { nav, site, emailLink, phoneLink, whatsapp } from '@/lib/content'
import { Logo } from './ui'
import { PauseControl } from './Motion'

export function SocialLinks() {
  return (
    <div className="socials">
      {Object.entries(site.socials).map(([name, href]) => (
        <a key={name} href={href} rel="noreferrer" target="_blank">
          {name}
          <ArrowUpRight size={15} />
        </a>
      ))}
    </div>
  )
}
export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Logo full />
            <p>{site.home.intro}</p>
          </div>
          <div>
            <h3>Explore</h3>
            {nav.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
          </div>
          <div>
            <h3>Services</h3>
            {site.services.map((s, i) => (
              <Link key={s.title} href={'/services#service-' + i}>
                {s.title}
              </Link>
            ))}
            <Link href="/careers#apply">Apply to CallCo</Link>
          </div>
          <div>
            <h3>Get in touch</h3>
            <a href={emailLink}>{site.email}</a>
            <a href={phoneLink(site.phones[0])}>{site.phones[0]}</a>
            <a href={whatsapp}>
              WhatsApp <ArrowUpRight size={15} />
            </a>
            <p>{site.address}</p>
          </div>
        </div>
        <div className="flex justify-between items-center gap-4">
          <SocialLinks />
          <a href="#top" aria-label="Back to top" className="icon-button shrink-0">
            <ArrowUp size={20} />
          </a>
        </div>
        <div aria-hidden className="watermark">
          CallCo
        </div>
        <div className="copyright">
          <span>
            © {new Date().getFullYear()} {site.name} · Powered by {site.partner}
          </span>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms and Conditions</Link>
          <PauseControl />
        </div>
      </div>
    </footer>
  )
}
