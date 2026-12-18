import Link from 'next/link'
import { ArrowDown, ArrowUpRight, ChevronDown, Mail, MessageCircle, Phone } from 'lucide-react'
import { SocialLinks } from '@/components/Footer'
import { ContactForm } from '@/components/Forms'
import { Signal } from '@/components/Signal'
import { Label } from '@/components/ui'
import { emailLink, maps, phoneLink, site, whatsapp } from '@/lib/content'
import { meta } from '@/lib/seo'
import OfficeMap from './OfficeMap'
import styles from './contact.module.css'

export const metadata = meta(
  '/contact',
  'Contact our Rawalpindi office',
  'Discuss customer engagement, outreach and BPO services with CallCo. Send a message, call, use WhatsApp or find our office near Rehmanabad Metro Station.',
)

export default function Contact() {
  const [primary, ...additional] = site.phones
  return (
    <>
      <header className={styles.hero}>
        <Signal />
        <div className="wrap">
          <Label>Contact us</Label>
          <h1>
            Every Great Connection
            <br /> Starts With <span className="ink">a Conversation.</span>
          </h1>
          <a href="#inquiry" aria-label="Go to the inquiry form" className={styles.beacon}>
            <ArrowDown />
          </a>
        </div>
      </header>

      <div className={`wrap grid12 ${styles.channels}`}>
        <section id="inquiry" className={styles.message}>
          <h2>Send a message.</h2>
          <p>
            Looking for work?{' '}
            <Link href="/careers#apply">
              Apply through Careers <ArrowUpRight size={16} />
            </Link>
          </p>
          <ContactForm />
        </section>

        <section className={styles.direct} data-reveal>
          <h2>Reach us directly.</h2>
          <div className={styles.methods}>
            <a href={emailLink}>
              <Mail />
              <span>
                Email us<strong>{site.email}</strong>
              </span>
            </a>
            <a href={phoneLink(primary)}>
              <Phone />
              <span>
                Call us<strong>{primary}</strong>
              </span>
            </a>
            <a href={whatsapp} target="_blank" rel="noreferrer">
              <MessageCircle />
              <span>
                WhatsApp
                <strong>
                  Start a chat <ArrowUpRight size={18} />
                </strong>
              </span>
            </a>
          </div>
          {additional.length > 0 && (
            <details className={styles.more}>
              <summary>
                Additional numbers <ChevronDown size={16} />
              </summary>
              <p>We’re confirming these lines. Use the main number for personal inquiries.</p>
              {additional.map((number) => (
                <a key={number} href={phoneLink(number)}>
                  {number}
                </a>
              ))}
            </details>
          )}
          <SocialLinks />
        </section>
      </div>

      <section className={`wrap grid12 section ${styles.office}`} data-reveal>
        <div>
          <Label>
            {site.city}, {site.country}
          </Label>
          <h2>Find our office.</h2>
          <address className="lead">
            <strong>{site.name}</strong>
            <br />
            {site.address}
          </address>
          <a className="text-link" href={maps} target="_blank" rel="noreferrer">
            Open in Maps <ArrowUpRight size={18} />
          </a>
        </div>
        <OfficeMap query={site.map} />
      </section>
    </>
  )
}
