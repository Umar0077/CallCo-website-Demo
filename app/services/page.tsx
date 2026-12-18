import { site } from '@/lib/content'
import { meta } from '@/lib/seo'
import { Label, TextLink } from '@/components/ui'
import { ServicesList, OfferClose, WorkplaceImage } from '@/components/Offerings'
import styles from './services.module.css'

export const metadata = meta(
  '/services',
  'Call center and outsourcing services',
  `Explore how ${site.name} in ${site.city}, ${site.country} can help with customer engagement, outbound calling and business process outsourcing.`,
)

export default function Services() {
  return (
    <>
      <section className={`offer-intro service-intro ${styles.intro}`}>
        <svg
          className={styles.ribbons}
          aria-hidden="true"
          viewBox="0 0 1100 550"
          preserveAspectRatio="none"
          fill="none"
        >
          {Array.from({ length: 18 }, (_, i) => (
            <path
              key={i}
              d={`M-10 ${392 + 6 * i} C270 ${610 - i * 4} 355 ${320 - i * 8} 560 ${277 - i * 5} S902 ${-64 + 8 * i} 1120 ${164 + 11 * i}`}
              stroke="currentColor"
              strokeWidth={i === 8 ? 1.5 : 0.8}
              opacity={i === 8 ? 0.6 : 0.22}
            />
          ))}
        </svg>
        <div className="wrap grid12">
          <div className={`service-intro-copy ${styles.copy}`}>
            <Label>Our services</Label>
            <h1>
              Before, during <br />
              and <span className="ink">after a call.</span>
            </h1>
            <p className="lead">
              From the first introduction to the next follow-up, explore where our {site.city} team could
              support your customers.
            </p>
            <TextLink href="/campaigns">See our campaign experience</TextLink>
          </div>
          <WorkplaceImage index={2} preload />
        </div>
      </section>
      <ServicesList />
      <OfferClose />
    </>
  )
}
