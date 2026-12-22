import Image from 'next/image'
import { MessagesSquare, Route, Globe2 } from 'lucide-react'
import { getSite } from '@/lib/cms'
import { brandName } from '@/lib/public-site'
import { Label, Action, WaveIcon } from './ui'
import { Gallery } from './Gallery'
import { Signal } from './Signal'
import './story.css'

export async function HomeStory() {
  const site = await getSite()
  const photo = site.gallery[1]
  return (
    <>
      <section className="section process">
        <svg className="process-traces" viewBox="0 0 720 240" fill="none" aria-hidden="true">
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              stroke="currentColor"
              strokeWidth={i === 5 ? 1.5 : 0.8}
              strokeOpacity={i === 5 ? 0.6 : 0.22}
              d={`M-10 ${68 + 14 * i} C150 ${55 + i * 21} 204 ${252 - i * 17} 377 136 S595 ${-23 + i * 17} 735 ${110 + i * 8}`}
            />
          ))}
          <circle cx="377" cy="136" r="3.5" fill="currentColor" />
          <circle cx="377" cy="136" r="12" stroke="currentColor" strokeOpacity="0.5" />
        </svg>
        <div className="wrap grid12">
          <div>
            <Label>How we work</Label>
            <h2 data-reveal>
              A plan for your <span className="ink">campaign.</span>
            </h2>
            <p className="lead mt-6">
              Here’s one way we could structure a project together. The details depend on your customers,
              goals and team.
            </p>
            <div className="actions">
              <Action href="/contact#inquiry" secondary>
                Discuss a project
              </Action>
            </div>
          </div>
          <ol>
            {site.process.map(([title, text], i) => (
              <li key={title}>
                <span className="step-number" aria-hidden>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="step-copy" data-reveal>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="wrap section">
        <Label>Why {brandName(site)}</Label>
        <h2 data-reveal>What makes a good call?</h2>
        <div className="reasons">
          {[
            [
              MessagesSquare,
              'A person who listens',
              'A clear question, time to answer and a helpful next step give customers room to explain what they need.',
            ],
            [
              Route,
              'Context that travels',
              'A useful handover tells the next person what the customer asked and what still needs attention.',
            ],
            [
              Globe2,
              'Campaign experience',
              'Our work on international outreach, including ACA and Medicare campaigns, gives us a starting point for your brief.',
            ],
          ].map(([Icon, title, copy], index) => (
            <article key={String(title)} data-reveal data-stagger={index}>
              <Icon size={38} strokeWidth={1.4} aria-hidden="true" />
              <h3>{String(title)}</h3>
              <p>{String(copy)}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="recruit">
        <div className="recruit-photo">
          <Image src={photo.src} unoptimized={photo.src.startsWith('/media/')} alt={photo.alt} fill sizes="100vw" />
        </div>
        <div className="wrap section relative">
          <p className="eyebrow" data-reveal>
            <WaveIcon /> Careers at {brandName(site)}
          </p>
          <h2 data-reveal>{site.home.careers}</h2>
          <p className="lead mt-6" data-reveal>
            Interested in calling, customer service, HR or virtual assistance? Tell us where you’d like to
            grow.
          </p>
          <div className="actions" data-reveal>
            <Action href="/careers">Explore Careers</Action>
          </div>
        </div>
      </section>
      <Gallery />
      <section className="closer section">
        <Signal />
        <div className="closing-rings" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <div className="wrap">
          <h2>{site.home.closing}</h2>
          <div className="actions justify-center">
            <Action href="/contact">Contact {brandName(site)}</Action>
          </div>
        </div>
      </section>
    </>
  )
}
