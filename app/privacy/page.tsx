import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import PrivacyPage from '@/frontend/legal/PrivacyPage'

export async function generateMetadata() {
  return meta('/privacy')
}

export default async function Privacy() {
  const site = await getSite()
  return (
    <>
      <PrivacyPage site={site} />
      <PageSchema page="/privacy" site={site} />
    </>
  )
}
