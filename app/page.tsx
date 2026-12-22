import { getSite } from '@/lib/cms'
import { meta } from '@/lib/seo'
import { Action, WaveIcon } from '@/components/ui'
import Core from '@/components/Core'
import { Intro } from '@/components/Motion'
import { AboutPreview, ServicesPreview, CampaignsPreview } from '@/components/Offerings'
import { HomeStory } from '@/components/HomeStory'
import { Signal } from '@/components/Signal'
import { ArrowDown } from 'lucide-react'
import './hero.css'

export async function generateMetadata() {
  const site = await getSite()
  return meta('/', `${site.name} | Call center & BPO services in ${site.city}`, site.home.description)
}

export default async function Home() {
  const site = await getSite()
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
      <AboutPreview />
      <ServicesPreview />
      <CampaignsPreview />
      <HomeStory />
    </>
  )
}
