import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import TermsPage from '@/frontend/legal/TermsPage'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/terms',
    'Terms and Conditions',
    `Read the terms for using the ${brandName(site)} website, exploring campaigns, contacting the team and applying for opportunities.`,
  )
}

export default async function Terms() {
  return <TermsPage site={await getSite()} />
}
