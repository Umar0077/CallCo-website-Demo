import { ArrowUpRight, CakeSlice, MessagesSquare, MicVocal, Play } from 'lucide-react'
import type { Site } from '@/shared/content'
import { brandName } from '@/shared/public-site'
import { Action, Label, TextLink } from '@/frontend/components/ui'
import styles from './about.module.css'

const moments = [
  {
    title: 'The tongue-twister break',
    copy: 'Give a room full of people who talk for a living a tricky sentence and a microphone. See who gets through it in one go.',
    platform: 'Instagram',
    href: 'https://www.instagram.com/callcobpo/reel/DhLhUPOt3US/',
    Icon: MicVocal,
  },
  {
    title: 'A birthday on the floor',
    copy: 'The headsets come off for a few minutes as the team gathers around a colleague’s birthday cake.',
    platform: 'Instagram',
    href: 'https://www.instagram.com/callcobpo/reel/Dg-7dsnianI/',
    Icon: CakeSlice,
  },
  {
    title: 'Manager meets Gen Z',
    copy: 'Two generations, one office and two very different takes on the conversation. A short workplace sketch from the team.',
    platform: 'Facebook',
    href: 'https://www.facebook.com/reel/2293602557868473/',
    Icon: MessagesSquare,
  },
] as const

// An illustration keeps the office introduction independent of stock photographs.
function OfficeSignal() {
  return (
    <svg className={styles.signal} viewBox="0 0 500 320" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pin-surface" x2="0.6" y2="1">
          <stop stopColor="#fff1c8" />
          <stop offset=".46" stopColor="var(--accent-light)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      <g stroke="var(--cyan)">
        {[35, 65, 102, 148, 202, 265].map((r, i) => (
          <ellipse key={r} cx="250" cy="221" rx={r} ry={r * .32}
            opacity={.65 - .1 * i} strokeDasharray={i % 2 ? '2 5' : undefined} />
        ))}
        <path d="M0 221h500" opacity=".52" />
        <g strokeWidth="3" strokeLinecap="round">
          {[7, 13, 6, 23, 40, 19, 53, 82, 31, 47, 18, 11, 20, 8, 5].map((h, i) => (
            <path key={i} d={`M${55 + 9 * i} ${221 - h / 2}v${h} M${445 - 9 * i} ${221 - h / 2}v${h}`} />
          ))}
        </g>
      </g>
      <ellipse cx="250" cy="221" rx="13" ry="4" fill="var(--cyan)" />
      <g className={styles.pin}>
        <path fill="url(#pin-surface)" fillRule="evenodd"
          d="M250 210C238 195 179 143 179 99a71 71 0 1 1 142 0c0 44-59 96-71 111ZM250 60a39 39 0 1 0 0 78 39 39 0 1 0 0-78Z" />
        <path d="M196 94a54 54 0 0 1 54-49" stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".65" />
        <path d="M232 94v10m9-19v28m9-35v42m9-32v22m9-16v10" stroke="var(--cyan)" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export default function AboutPage({ site }: { site: Site }) {
  const brand = brandName(site)
  const heading = site.home.about
  return (
    <>
      <header className={styles.intro}>
        <div className="wrap grid12">
          <div className={styles.copy}>
            <Label>About {brand}</Label>
            <h1>{heading.endsWith(site.city) ? (
              <>{heading.slice(0, -site.city.length)}<span className="ink">{site.city}</span></>
            ) : heading}</h1>
            <p className="lead">{site.home.intro}</p>
            <p>
              A customer might know exactly what they want or have just one question about a missed
              call. Our job starts with listening for the difference. From there, the agent can answer
              within the agreed brief, arrange another conversation or involve the right person on your team.
            </p>
          </div>
          <div className={styles.place}>
            <OfficeSignal />
            <dl className={styles.facts}>
              <div><dt>Founded</dt><dd>{site.founded}</dd></div>
              <div><dt>Location</dt><dd>{site.city}, {site.country}</dd></div>
              <div><dt>Powered by</dt><dd>{site.partner}</dd></div>
            </dl>
          </div>
        </div>
      </header>

      <section className={`wrap grid12 ${styles.coach}`} data-reveal>
        <h2>What good coaching sounds like</h2>
        <div className={styles.dialogue}>
          <Label>Example conversation</Label>
          <p>Imagine a caller says, “I already explained that <strong>yesterday.</strong>”</p>
          <p>An agent could start the questions all over again. Checking the notes first gives the caller a better starting point.</p>
          <p>“Let me check what we have so far. What were you expecting to happen <strong>today?</strong>”</p>
        </div>
        <div className={styles.guidance}>
          <p>
            That small change gives a team lead something specific to coach. Did the agent notice
            the word “yesterday”? Did they check what had already happened? Could a colleague act
            on the note they left behind?
          </p>
          <TextLink href="/blog/better-call-handovers">Read our guide to call handovers</TextLink>
        </div>
      </section>

      <section id="life-at-callco" className={`wrap ${styles.life}`} aria-labelledby="life-heading">
        <h2 id="life-heading">Life at {brand}</h2>
        <ul className="grid12">
          {moments.map(({ title, copy, href, platform, Icon }) => (
            <li key={href} data-reveal>
              <a href={href} rel="noopener noreferrer" target="_blank">
                <div className={styles.poster}>
                  <Icon className={styles.graphic} aria-hidden="true" />
                  <h3>{title}</h3>
                  <span className={styles.play}><Play size={20} fill="currentColor" aria-hidden="true" /></span>
                </div>
                <p>{copy}</p>
                <span className="text-link">
                  Watch on {platform} <ArrowUpRight size={18} aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={`wrap grid12 ${styles.visit}`} data-reveal>
        <h2>Visit the {site.city} office</h2>
        <div>
          <p>{site.address}</p>
          <p>If you’re coming for an interview, confirm the date and time with recruitment before travelling.</p>
          <div className="actions">
            <Action href="/contact#office">Get directions</Action>
            <TextLink href="/careers">Explore roles</TextLink>
          </div>
        </div>
      </section>
    </>
  )
}
