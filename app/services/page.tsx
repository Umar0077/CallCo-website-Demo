import { getSite } from '@/lib/cms'
import { meta } from '@/lib/seo'
import { Action, Label, TextLink } from '@/components/ui'
import { ServicesList, WorkplaceImage } from '@/components/Offerings'
import styles from './services.module.css'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/services',
    'Call center and outsourcing services',
    `Explore how ${site.name} in ${site.city}, ${site.country} can help with customer engagement, outbound calling and business process outsourcing.`,
  )
}

// Group the bars into four paths so each phrase can move as a unit.
const phrases = [
  [2, 3, 4, 7, 4, 8, 15, 11, 21, 14, 9, 12, 6, 4, 3, 2, 3, 6, 4, 3],
  [4, 8, 5, 12, 18, 12, 27, 36, 22, 31, 19, 9, 15, 9, 5, 4, 7, 4, 3, 5],
  [8, 4, 10, 13, 21, 12, 18, 9, 5, 3, 6, 10, 17, 22, 14, 9, 7, 4, 5, 3],
  [4, 9, 6, 13, 22, 15, 24, 12, 9, 4, 7, 4, 4, 2, 3, 2, 1, 2, 1, 1],
].map((levels, index) =>
  levels.map((h, i) => `M${40 + index * 120 + i * 6} ${50 - h}v${h * 2}`).join(' '),
)

function VoiceSignal({ closing = false }: { closing?: boolean }) {
  return (
    <div className={`${styles.signal} ${closing ? styles.relay : styles.voice}`} aria-hidden="true">
      <svg viewBox="0 0 560 100" fill="none" strokeLinecap="round" strokeWidth="2.6">
        {phrases.map((phrase) => (
          <path key={phrase} d={phrase} />
        ))}
      </svg>
      <i className={styles.pulse} />
      <i className={styles.node} />
    </div>
  )
}

export default async function Services() {
  const site = await getSite()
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
              <span className={styles.line}>
                <span>Before, during</span>
              </span>{' '}
              <span className={styles.line}>
                <span>and <span className="ink">after a call.</span></span>
              </span>
            </h1>
            <p className="lead">
              From the first introduction to the next follow-up, explore where our {site.city} team could
              support your customers.
            </p>
            <TextLink href="/campaigns">See our campaign experience</TextLink>
          </div>
          <div className={styles.studio}>
            <WorkplaceImage index={2} preload />
            <VoiceSignal />
          </div>
        </div>
      </section>
      <ServicesList />
      <section className={`offer-close ${styles.close}`}>
        <div className="wrap" data-reveal>
          <h2>
            Tell us about your <span className="ink">next campaign.</span>
          </h2>
          <VoiceSignal closing />
          <Action href="/contact#inquiry">Let’s Talk</Action>
        </div>
      </section>
    </>
  )
}
