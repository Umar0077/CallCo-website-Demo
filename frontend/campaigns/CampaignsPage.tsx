import type { Site } from '@/shared/content'
import { Label } from '@/frontend/components/ui'
import { OfferClose } from '@/frontend/components/Offerings'
import { CampaignArt } from '@/frontend/components/ServiceArt'
import { CampaignDirectory } from '@/frontend/components/CampaignDirectory'

export default function CampaignsPage({ site }: { site: Site }) {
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
              Browse our call center campaigns and business support work by category. Select a campaign
              to ask about availability.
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
