import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { Site } from '@/shared/content'
import { brandName } from '@/shared/public-site'
import { Label, TextLink } from './ui'
import { CampaignList, CampaignNotice } from './CampaignList'
import { ServiceArt, ServiceMarker } from './ServiceArt'
import './offerings.css'

type WorkplaceImageProps = { gallery: Site['gallery']; index: number; preload?: boolean }

export function WorkplaceImage({ gallery, index, preload = false }: WorkplaceImageProps) {
  const photo = gallery[index] ?? gallery[0]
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

export function ServicesPreview({ services }: { services: Site['services'] }) {
  return (
    <section className="section service-preview">
      <div className="wrap">
        <div className="offer-head" data-reveal>
          <div>
            <Label>Our services</Label>
            <h2>Which calls do you need help with?</h2>
          </div>
          <TextLink href="/services">Explore all services</TextLink>
        </div>
        <ul className="service-tiles">
          {services.map((service, index) => (
            <li
              key={service.title}
              data-tilt
              data-stagger={index % 3}
              data-service={service.icon}
              data-reveal
            >
              <Link href={'/services#service-' + index}>
                <div className="service-tile-top">
                  <ServiceMarker shape={service.icon} index={index} />
                  <span className="service-arrow"><ArrowUpRight size={20} aria-hidden="true" /></span>
                </div>
                <div className="service-visual">
                  <ServiceArt shape={service.icon} />
                </div>
                <div className="service-tile-body">
                  <h3>{service.title}</h3>
                  <p>{service.summary}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function CampaignsPreview({ site }: { site: Site }) {
  return (
    <section className="section wrap campaign-preview">
      <div className="offer-head" data-reveal>
        <div>
          <Label>Campaigns</Label>
          <h2>Explore our campaign experience</h2>
          <p className="lead">Our work has included U.S. healthcare and insurance outreach, along with recruitment and virtual assistance. Choose an area to see what a typical conversation or task could involve.</p>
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
