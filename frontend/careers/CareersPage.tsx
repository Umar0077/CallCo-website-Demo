import type { Site } from '@/shared/content'
import Image from 'next/image'
import { brandName } from '@/shared/public-site'
import { Action, Label } from '@/frontend/components/ui'
import { Plus } from 'lucide-react'
import './careers.css'
import './directory.css'
import { Directory } from './Directory'

export default function CareersPage({ site }: { site: Site }) {
  const { jobs } = site
  return (
    <>
      <section className="career-stage">
        <div className="career-hero wrap grid12">
          <div>
            <Label>Careers at {brandName(site)}</Label>
            <h1>
              <span>Build Skills.</span> <span>Create Opportunities.</span>{' '}
              <span className="ink">Grow With {brandName(site)}.</span>
            </h1>
            <p className="lead">
              {jobs.length
                ? 'Compare shifts, locations and experience requirements, then apply for the role that fits you.'
                : `Interested in a call center job in ${site.city}? Send your résumé for future roles, even if you’re new to customer service.`}
            </p>
            <div className="actions">
              <Action href={jobs.length ? '#directory' : '#apply'}>
                {jobs.length ? 'View open roles' : 'Register Your Interest'}
              </Action>
              <Action href="#faq" secondary>
                Read FAQs
              </Action>
            </div>
          </div>
          <figure>
            <div className="career-orbits" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <div className="career-portrait">
              <Image
                src={site.gallery[0].src}
                unoptimized={site.gallery[0].src.startsWith('/media/')}
                fill
                sizes="(max-width:760px) 135vw, (min-width:1920px) 1344px, 75vw"
                alt={site.gallery[0].alt}
                preload
              />
              <div className="career-wave" aria-hidden="true">
                {[8, 13, 20, 10, 28, 36, 19, 12, 23, 16, 8, 13, 6].map((height, index) => (
                  <i key={index} style={{ height, animationDelay: -index * 0.17 + 's' }} />
                ))}
              </div>
            </div>
          </figure>
        </div>
      </section>
      <Directory jobs={jobs} />
      <section className="wrap section career-faq grid12" id="faq">
        <div data-reveal>
          <Label>Applying to {brandName(site)}</Label>
          <h2>Common questions.</h2>
        </div>
        <div>
          {site.faq.map(([q, a]) => (
            <details key={q} data-reveal>
              <summary>
                <span>{q}</span>
                <Plus size={23} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
