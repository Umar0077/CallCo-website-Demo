import type { Site } from '@/shared/content'
import Link from 'next/link'
import { ArrowDown, ArrowUpRight, Mail, MessageCircle, Phone } from 'lucide-react'
import { SocialLinks } from '@/frontend/components/Footer'
import { ContactForm } from '@/frontend/components/Forms'
import { Signal } from '@/frontend/components/Signal'
import { Action, Label } from '@/frontend/components/ui'
import { brandName, emailLink, maps, phoneLink, whatsapp } from '@/shared/public-site'
import OfficeMap from './OfficeMap'
import styles from './contact.module.css'

export default function ContactPage({ site }: { site: Site }) {
  const [primary] = site.phones
  const brand = brandName(site)
  return (
    <>
      <header className={styles.hero}>
        <Signal />
        <div className="wrap">
          <Label>Contact {brand}</Label>
          <h1>How can we <span className="ink">help?</span></h1>
        </div>
      </header>

      <div className={`wrap grid12 ${styles.paths}`}>
        <section>
          <h2>I’m planning a campaign</h2>
          <p>
            Tell us who you want to reach, the work you need covered and the time zone your customers
            are in. If you have an estimate of weekly call volume, include it. Please keep customer
            names, phone lists and policy details out of your message.
          </p>
          <a className="action" href="#inquiry">
            <span>Start an enquiry</span> <ArrowDown size={18} aria-hidden="true" />
          </a>
        </section>
        <section>
          <h2>I’m looking for work</h2>
          <p>
            Use the Careers form to select a role, share your availability and attach your CV.
            You can register even when we have no open positions.
          </p>
          <Action href="/careers" secondary>Go to Careers</Action>
        </section>
      </div>

      <div className={`wrap grid12 ${styles.channels}`}>
        <section id="inquiry" className={styles.message} tabIndex={-1} aria-labelledby="message-heading">
          <h2 id="message-heading">Send a message</h2>
          <ContactForm />
        </section>

        <section className={styles.direct} data-reveal>
          <h2>Reach our office</h2>
          <div className={styles.methods}>
            <a href={phoneLink(primary)}>
              <Phone />
              <span>
                Phone<strong>{primary}</strong>
              </span>
            </a>
            <a href={whatsapp(primary)} target="_blank" rel="noopener noreferrer">
              <MessageCircle />
              <span>
                WhatsApp
                <strong>
                  {primary} <ArrowUpRight size={18} />
                </strong>
              </span>
            </a>
            <a href={emailLink(site.email)}>
              <Mail />
              <span>
                Recruitment email<strong>{site.email}</strong>
              </span>
            </a>
          </div>
          <section className={styles.online}>
            <h2>Find {brand} online</h2>
            <p>
              See office moments on Instagram and Facebook, or follow our LinkedIn page for company
              updates. For the latest vacancy status, check <Link href="/careers">Careers</Link>.
            </p>
            <SocialLinks socials={site.socials} brand={brand} />
          </section>
        </section>
      </div>

      <section id="office" className={`wrap grid12 section ${styles.office}`} data-reveal>
        <div>
          <Label>
            {site.city}, {site.country}
          </Label>
          <h2>Find our office</h2>
          <address className="lead">
            <strong>{site.name}</strong>
            <br />
            {site.address}
          </address>
          <p>Coming for an interview? Confirm your appointment with the recruitment team before setting out.</p>
          <a className="text-link" href={maps(site.map)} target="_blank" rel="noopener noreferrer">
            Open in Maps <ArrowUpRight size={18} />
          </a>
        </div>
        <OfficeMap query={site.map} />
      </section>
    </>
  )
}
