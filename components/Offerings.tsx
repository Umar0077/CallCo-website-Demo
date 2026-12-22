import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Headphones, Network, PhoneOutgoing, type LucideIcon } from 'lucide-react'
import { getSite } from '@/lib/cms'
import { brandName } from '@/lib/public-site'
import { Action, Label, TextLink } from './ui'
import { CampaignList, CampaignNotice } from './CampaignList'
import { ServiceArt } from './ServiceArt'
import './offerings.css'

const icons: Record<string, LucideIcon> = { headphones: Headphones, phone: PhoneOutgoing, network: Network }

export async function WorkplaceImage({ index, preload = false }: { index: number; preload?: boolean }) {
  const site = await getSite()
  const photo = site.gallery[index] ?? site.gallery[0]
  if (!photo) return null
  return (
    <figure className="workplace-image">
      <div data-photo>
        <Image
          src={photo.src}
          unoptimized={photo.src.startsWith('/media/')}
          alt={photo.alt}
          fill
          preload={preload}
          sizes="(max-width:760px) 90vw, (min-width:1920px) 820px, 44vw"
        />
      </div>
    </figure>
  )
}

export async function AboutPreview() {
  const site = await getSite()
  return (
    <section className="section wrap grid12 about-preview" id="about">
      <WorkplaceImage index={0} />
      <div className="about-preview-copy" data-reveal="sequence">
        <Label>About {brandName(site)}</Label>
        <h2>{site.home.about}</h2>
        <p className="lead">{site.home.intro}</p>
        <TextLink href="/about">Get to know {brandName(site)}</TextLink>
      </div>
    </section>
  )
}

export async function ServicesPreview() {
  const site = await getSite()
  return (
    <section className="section service-preview">
      <div className="wrap">
        <div className="offer-head" data-reveal>
          <div>
            <Label>Our services</Label>
            <h2>
              What we do<span className="ink">.</span>
            </h2>
          </div>
          <TextLink href="/services">Explore all services</TextLink>
        </div>
        <ul className="service-tiles">
          {site.services.map((service, index) => {
            const Icon = icons[service.icon] ?? Network
            return (
              <li
                key={service.title}
                data-tilt
                data-stagger={index % 3}
                data-service={service.icon}
                data-reveal
              >
                <Link href={'/services#service-' + index}>
                  <div className="service-visual">
                    <ServiceArt shape={service.icon} />
                  </div>
                  <div className="service-tile-body">
                    <div>
                      <Icon size={22} aria-hidden="true" />
                      <ArrowUpRight size={23} aria-hidden="true" />
                    </div>
                    <h3>{service.title}</h3>
                    <p>{service.summary}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export async function ServicesList() {
  const site = await getSite()
  return (
    <section className="wrap service-list" aria-label="Service details">
      {site.services.map((service, index) => {
        const Icon = icons[service.icon] ?? Network
        return (
          <article
            className="grid12"
            key={service.title}
            id={'service-' + index}
            data-service={service.icon}
          >
            <div className="service-visual" data-reveal>
              <ServiceArt shape={service.icon} />
            </div>
            <div className="service-body" data-reveal="sequence">
              <div className="micro">
                <Icon size={22} aria-hidden="true" /> Service {String(index + 1).padStart(2, '0')}
              </div>
              <h2>{service.title}</h2>
              <p className="lead">{service.details}</p>
              <TextLink href={'/contact?service=' + encodeURIComponent(service.title) + '#inquiry'}>
                Discuss {service.title.toLowerCase()}
              </TextLink>
            </div>
          </article>
        )
      })}
    </section>
  )
}

export async function CampaignsPreview() {
  const site = await getSite()
  return (
    <section className="section wrap campaign-preview">
      <div className="offer-head" data-reveal>
        <div>
          <Label>Campaign experience</Label>
          <h2>
            Our campaigns<span className="ink">.</span>
          </h2>
        </div>
        <TextLink href="/campaigns">Browse campaigns</TextLink>
      </div>
      <div data-reveal>
        <CampaignList entries={site.campaigns} preview />
      </div>
      <CampaignNotice brand={brandName(site)} />
    </section>
  )
}

export function OfferClose({ careers = false }: { careers?: boolean }) {
  return (
    <section className="offer-close">
      <div className="wrap offer-head" data-reveal>
        <h2>{careers ? 'Interested in campaign work?' : 'Tell us about your next campaign.'}</h2>
        {careers ? (
          <Action href="/careers">Explore careers</Action>
        ) : (
          <Action href="/contact#inquiry">Let’s Talk</Action>
        )}
      </div>
    </section>
  )
}
