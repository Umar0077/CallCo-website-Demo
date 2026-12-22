import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import PrivacyPage from '@/frontend/legal/PrivacyPage'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/privacy',
    'Privacy Policy',
    `See how ${brandName(site)} handles website inquiries, recruitment information and résumés, and how to request access, corrections or deletion.`,
  )
}

export default async function Privacy() {
  return <PrivacyPage site={await getSite()} />
}
