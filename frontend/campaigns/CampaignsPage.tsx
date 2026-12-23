import type { Site } from '@/shared/content'
import { brandName } from '@/shared/public-site'
import { Action, Label } from '@/frontend/components/ui'
import { CampaignArt } from '@/frontend/components/ServiceArt'
import { CampaignDirectory } from '@/frontend/components/CampaignDirectory'
import { CampaignNotice } from '@/frontend/components/CampaignList'
import styles from './campaigns.module.css'

export default function CampaignsPage({ site }: { site: Site }) {
  return (
    <>
      <section className={`offer-intro campaign-intro ${styles.intro}`}>
        <div className="wrap grid12">
          <div className="campaign-intro-copy">
            <Label>Campaign experience</Label>
            <h1>What would our team handle on <span className="ink">your campaign?</span></h1>
            <p className="lead">
              Choose an area to see the kind of question an agent might hear, what they can record
              and where your team could take over.
            </p>
            <CampaignNotice brand={brandName(site)} />
          </div>
          <CampaignArt />
        </div>
      </section>
      <CampaignDirectory campaigns={site.campaigns} />
      <section className={`offer-close ${styles.close}`}>
        <div className="wrap offer-head">
          <h2>Looking for a role on a campaign?</h2>
          <Action href="/careers">Explore roles</Action>
        </div>
      </section>
    </>
  )
}
