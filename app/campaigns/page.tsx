import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import CampaignsPage from '@/frontend/campaigns/CampaignsPage'

export async function generateMetadata() {
  return meta('/campaigns')
}

export default async function Campaigns() {
  const site = await getSite()
  return (
    <>
      <CampaignsPage site={site} />
      <PageSchema page="/campaigns" site={site} />
    </>
  )
}
