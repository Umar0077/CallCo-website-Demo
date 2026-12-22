import { MapPin } from 'lucide-react'
import { getSite } from '@/lib/cms'
import { brandName } from '@/lib/public-site'
import { meta } from '@/lib/seo'
import { Label, TextLink } from '@/components/ui'
import { Gallery } from '@/components/Gallery'
import { OfferClose, WorkplaceImage } from '@/components/Offerings'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/about',
    `About ${brandName(site)} in ${site.city}`,
    `Get to know ${site.name}, powered by ${site.partner}. Learn about our call center in ${site.city} and the people behind our customer engagement work.`,
  )
}

export default async function About() {
  const site = await getSite()
  return (
    <>
      <section className="offer-intro about-intro">
        <div className="wrap grid12">
          <div className="about-intro-copy">
            <Label>About {brandName(site)}</Label>
            <h1>
              Get to know <br />
              <span className="ink">{brandName(site)}.</span>
            </h1>
            <p className="lead">{site.home.intro}</p>
            <TextLink href="/services">Discover our services</TextLink>
          </div>
          <WorkplaceImage index={1} preload />
        </div>
      </section>
      <div className="wrap">
        <dl className="company-facts" data-reveal>
          <div>
            <dt className="micro">Founded</dt>
            <dd>
              <span className="sr-only">{site.founded}</span>
              <span aria-hidden="true" data-counter>
                {site.founded}
              </span>
            </dd>
          </div>
          <div>
            <dt className="micro">Headquarters</dt>
            <dd>
              {site.city}, {site.country}
            </dd>
          </div>
          <div>
            <dt className="micro">Powered by</dt>
            <dd>{site.partner}</dd>
          </div>
        </dl>
        <section className="grid12 company-story section">
          <div data-reveal>
            <Label>Our work</Label>
            <h2>From {site.city} to the other end of the line.</h2>
          </div>
          <div data-reveal>
            <p className="lead">
              A customer calls back after a missed call. They want to know who called, why, and whether they
              need to do anything. The person who answers can make all three things clear in a few
              sentences.
            </p>
            <p className="lead">
              That kind of conversation is central to our work in call center operations, marketing and
              business process outsourcing. Our experience includes outreach for Affordable Care Act and
              Medicare campaigns.
            </p>
            <TextLink href="/campaigns">Explore our campaigns</TextLink>
          </div>
        </section>
      </div>
      <Gallery />
      <section className="wrap grid12 section company-story">
        <div data-reveal>
          <Label>Working here</Label>
          <h2>The skills we look for.</h2>
        </div>
        <div data-reveal>
          <p className="lead">
            Listen for the detail that changes the question. Give someone time to finish. When a colleague
            takes over, share enough context that the customer can pick up where they left off.
          </p>
          <p className="lead">
            If that sounds familiar, tell us about a time you helped someone find an answer. Your example
            could come from a call center, a shop floor or a classroom.
          </p>
          <TextLink href="/careers">Build your career with us</TextLink>
          <div className="company-location">
            <MapPin size={21} aria-hidden="true" />
            <div>
              <p>{site.address}</p>
              <TextLink href="/contact">Contact the office</TextLink>
            </div>
          </div>
        </div>
      </section>
      <OfferClose />
    </>
  )
}
