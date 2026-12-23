import type { Site } from '@/shared/content'
import { Action, WaveIcon } from '@/frontend/components/ui'
import Core from '@/frontend/components/Core'
import { Callback } from './Callback'
import { ServicesPreview, CampaignsPreview } from '@/frontend/components/Offerings'
import { HomeStory } from '@/frontend/components/HomeStory'
import { Signal } from '@/frontend/components/Signal'
import { ArrowDown } from 'lucide-react'
import './hero.css'

export default function HomePage({ site }: { site: Site }) {
  return (
    <>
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
              <Action href="/contact">Discuss a campaign</Action>
              <Action href="/careers" secondary>
                Explore careers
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
            <WaveIcon />
          </div>
        </div>
      </section>
      <ul className="wrap home-facts" id="about" aria-label="Company facts">
        <li>{site.city}, {site.country}</li>
        <li>Established in {site.founded}</li>
        <li>International calling and business support</li>
      </ul>
      <ServicesPreview services={site.services} />
      <Callback />
      <CampaignsPreview site={site} />
      <HomeStory site={site} />
    </>
  )
}
