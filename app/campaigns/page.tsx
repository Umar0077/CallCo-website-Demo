import { getSite } from '@/lib/cms'
import { brandName } from '@/lib/public-site'
import { meta } from '@/lib/seo'
import { Label } from '@/components/ui'
import { OfferClose } from '@/components/Offerings'
import { CampaignArt } from '@/components/ServiceArt'
import { CampaignDirectory } from '@/components/CampaignDirectory'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/campaigns',
    'Call center campaigns and business support',
    `Explore ${brandName(site)}’s campaign experience in healthcare, insurance, virtual assistance and recruitment. Ask about current availability or share your project brief.`,
  )
}

export default async function Campaigns() {
  const site = await getSite()
  return (
    <>
      <section className="offer-intro campaign-intro">
        <div className="wrap grid12">
          <div className="campaign-intro-copy">
            <Label>Campaign directory</Label>
            <h1>
              Our <span className="ink">campaigns.</span>
            </h1>
            <p className="lead">
              Explore the work behind our calls and business support. Select a campaign to ask about current
              availability.
            </p>
          </div>
          <CampaignArt />
        </div>
      </section>
      <CampaignDirectory campaigns={site.campaigns} />
      <OfferClose careers />
    </>
  )
}
