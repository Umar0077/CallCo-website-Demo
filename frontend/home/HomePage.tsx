import type { Site } from '@/shared/content'
import { Action, WaveIcon } from '@/frontend/components/ui'
import Core from '@/frontend/components/Core'
import { Intro } from '@/frontend/components/Motion'
import { AboutPreview, ServicesPreview, CampaignsPreview } from '@/frontend/components/Offerings'
import { HomeStory } from '@/frontend/components/HomeStory'
import { Signal } from '@/frontend/components/Signal'
import { ArrowDown } from 'lucide-react'
import './hero.css'

export default function HomePage({ site }: { site: Site }) {
  return (
    <>
      <Intro />
      <section className="hero">
        <Signal />
        <Core />
        <div className="wrap hero-inner">
          <div className="hero-content">
            <div className="micro hero-id">
              <WaveIcon />
              {site.name}
              <i />
              Powered by {site.partner}
            </div>
            <h1>
              {site.home.headline.map((line, i) => (
                <span className={i === 2 ? 'ink' : ''} key={i}>
                  {line}{' '}
                </span>
              ))}
            </h1>
            <p className="lead">{site.home.description}</p>
            <div className="actions">
              <Action href="/services">Explore Our Services</Action>
              <Action href="/careers" secondary>
                Build Your Career
              </Action>
            </div>
          </div>
          <div className="hero-bottom">
            <a className="scroll micro" href="#about">
              <span className="icon-button">
                <ArrowDown size={18} />
              </span>
              <span className="scroll-caption">Scroll to explore</span>
            </a>
            <div className="place micro">
              <i />
              {site.city}, {site.country}
            </div>
          </div>
        </div>
      </section>
      <AboutPreview site={site} />
      <ServicesPreview services={site.services} />
      <CampaignsPreview site={site} />
      <HomeStory site={site} />
    </>
  )
}
