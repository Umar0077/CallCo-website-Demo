import type { Site } from '@/shared/content'
import { ArrowDown, Check, PhoneCall } from 'lucide-react'
import { Action, Label, TextLink } from '@/frontend/components/ui'
import { WorkplaceImage } from '@/frontend/components/Offerings'
import ServiceIndex from './ServiceIndex'
import { ServiceArt, ServiceMarker } from '@/frontend/components/ServiceArt'
import styles from './services.module.css'

// Match the form's machine values, never the order or icon of an edited service.
const examples = new Map([
  ['Customer Engagement', {
    heading: 'Example handover',
    text: '“The caller received the reminder and wants to change the appointment. Scheduling team to confirm available times.”',
    agree: 'Which questions can an agent answer directly? Who handles a request outside that list?',
    action: 'Discuss customer engagement',
  }],
  ['Outbound Outreach', {
    heading: 'Example opening',
    text: '“You asked us to call about your enquiry. Is now a good time, or would another time suit you better?”',
    agree: 'Define the permitted audience, calling window, follow-up rules and how to record a request for no further calls.',
    action: 'Plan an outbound campaign',
  }],
  ['Business Process Outsourcing', {
    heading: 'Example work queue',
    text: 'Send appointment changes to scheduling, group outstanding questions for a specialist and flag callback requests with a time and time zone.',
    agree: 'Which fields belong in a record? Who owns each task? What tells both teams the request is complete?',
    action: 'Discuss a workflow',
  }],
])

const checklist = [
  'Who should we contact, and why do they expect the call?',
  'Roughly how many conversations do you anticipate each week?',
  'Which hours and time zones do you need covered?',
  'What should happen when an agent reaches the limit of the brief?',
]

function ServicesList({ services }: { services: Site['services'] }) {
  return (
    <section className="wrap service-list" aria-label="Service details">
      <ServiceIndex titles={services.map(service => service.title)} />
      {services.map((service, index) => {
        const example = examples.get(service.title)
        return (
          <article
            key={service.title}
            className={styles.service}
            id={'service-' + index}
            tabIndex={-1}
            data-service={service.icon}
          >
            <div className={styles.definition} data-reveal>
              <ServiceMarker shape={service.icon} index={index} />
              <h2>{service.title}</h2>
              <p className="lead">{service.details}</p>
            </div>
            <div className={styles.example} data-service-example data-reveal>
              <div className={`service-visual ${styles.art}`}>
                <ServiceArt shape={service.icon} />
              </div>
              {example && (
                <div className={styles.excerpt}>
                  <h3 className="micro">{example.heading}</h3>
                  <p>{example.text}</p>
                </div>
              )}
            </div>
            <div className={styles.terms}>
              {example && (
                <>
                  <h3>What to agree first</h3>
                  <p>{example.agree}</p>
                </>
              )}
              <TextLink href={'/contact?' + new URLSearchParams({ service: service.title }) + '#inquiry'}>
                {example?.action ?? 'Discuss ' + service.title}
              </TextLink>
            </div>
          </article>
        )
      })}
    </section>
  )
}

// Short groups of bars animate independently, like syllables in a call.
const phrases = [
  [2, 3, 4, 7, 4, 8, 15, 11, 21, 14, 9, 12, 6, 4, 3, 2, 3, 6, 4, 3],
  [4, 8, 5, 12, 18, 12, 27, 36, 22, 31, 19, 9, 15, 9, 5, 4, 7, 4, 3, 5],
  [8, 4, 10, 13, 21, 12, 18, 9, 5, 3, 6, 10, 17, 22, 14, 9, 7, 4, 5, 3],
  [4, 9, 6, 13, 22, 15, 24, 12, 9, 4, 7, 4, 4, 2, 3, 2, 1, 2, 1, 1],
].flatMap((levels, group) =>
  [0, 5, 10, 15].map(start =>
    levels.slice(start, start + 5).map((h, i) =>
      `M${40 + group * 120 + (start + i) * 6} ${50 - h}v${h * 2}`,
    ).join(' '),
  ),
)

function VoiceSignal() {
  return (
    <div className={styles.voice} aria-hidden="true">
      <span><PhoneCall size={21} strokeWidth={1.75} /></span>
      <div className={styles.signal}>
        <svg viewBox="0 0 560 100" fill="none" strokeLinecap="round" strokeWidth="3">
          {phrases.map((phrase, i) => (
            <path key={phrase} d={phrase} style={{ animationDelay: `${-i * .13}s` }} />
          ))}
        </svg>
        <i className={styles.pulse} />
        <i className={styles.node} />
      </div>
    </div>
  )
}

export default function ServicesPage({ site }: { site: Site }) {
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
              className={i === 8 ? styles.current : undefined}
              stroke="currentColor"
              strokeWidth={i === 8 ? 1.5 : 0.8}
              opacity={i === 8 ? 0.6 : 0.22}
            />
          ))}
        </svg>
        <div className="wrap grid12">
          <div className={`service-intro-copy ${styles.copy}`}>
            <Label>Services for businesses</Label>
            <h1>
              <span>Customer calls</span>{' '}
              <span>and the <span className="ink">work</span></span>{' '}
              <span className="ink">that follows</span>
            </h1>
            <p className={`lead ${styles.description}`}>
              You decide where you need help. We can discuss a single step, such as returning a
              requested call, or a longer process that includes the conversation, a written update
              and follow-up by another team.
            </p>
            <div className={`actions ${styles.introActions}`}>
              <Action href="/contact#inquiry">Talk to our team</Action>
              <a className="text-link" href="#brief">What to send us <ArrowDown size={18} aria-hidden="true" /></a>
            </div>
          </div>
          <div className={styles.studio}>
            <div className={styles.dial} aria-hidden="true" />
            <div className={styles.orbit} aria-hidden="true"><i /><i /></div>
            <WorkplaceImage gallery={site.gallery} index={2} preload />
            <VoiceSignal />
          </div>
        </div>
      </section>
      <ServicesList services={site.services} />
      <section id="brief" className={`offer-close ${styles.close}`}>
        <div className="wrap">
          <h2>What to send us</h2>
          <ul>
            {checklist.map(item => (
              <li key={item}><Check aria-hidden="true" size={20} />{item}</li>
            ))}
          </ul>
          <div>
            <p className="lead">
              An estimate is enough to start. Save customer lists and private records for an agreed
              secure process.
            </p>
            <div className={`actions ${styles.actions}`}>
              <Action href="/contact">Send your brief</Action>
              <TextLink href="/blog/campaign-brief">Read the callback checklist</TextLink>
            </div>
          </div>
          <details className={styles.plan}>
            <summary>How we plan a campaign</summary>
            <ol>
              {site.process.map(([title, text]) => (
                <li key={title}><h3>{title}</h3><p>{text}</p></li>
              ))}
            </ol>
          </details>
        </div>
      </section>
    </>
  )
}
