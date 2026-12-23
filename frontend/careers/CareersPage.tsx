import type { Site } from '@/shared/content'
import Image from 'next/image'
import { brandName } from '@/shared/public-site'
import { Action, Label, TextLink } from '@/frontend/components/ui'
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
            <Label>Careers in {site.city} and beyond</Label>
            <h1>
              Which part of the conversation <span className="ink">suits you?</span>
            </h1>
            <p className="lead">
              You might enjoy starting a call, solving a customer’s problem or keeping a busy interview
              schedule organised. Explore what each role involves and tell us where your experience fits.
            </p>
            <div className="actions">
              <Action href="#roles">Explore roles</Action>
              <Action href="#apply" secondary>Register interest</Action>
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
                sizes="(max-width:767px) 100vw, (min-width:1440px) 660px, 48vw"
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
      <Directory initialJobs={jobs} />
      <section className="wrap section career-faq grid12" id="faq">
        <div data-reveal>
          <Label>Applying to {brandName(site)}</Label>
          <h2>Questions before you apply</h2>
          <div className="career-reading">
            <TextLink href="/blog/first-mock-call">Try a first mock call</TextLink>
            <TextLink href="/blog/customer-service-interview">Prepare an interview example</TextLink>
          </div>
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
