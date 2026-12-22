import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import CampaignsPage from '@/frontend/campaigns/CampaignsPage'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/campaigns',
    'Call center campaigns and business support',
    `Explore ${brandName(site)}’s campaign experience in healthcare, insurance, virtual assistance and recruitment. Ask about current availability or share your project brief.`,
  )
}

export default async function Campaigns() {
  return <CampaignsPage site={await getSite()} />
}
