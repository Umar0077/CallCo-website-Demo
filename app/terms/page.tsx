import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import TermsPage from '@/frontend/legal/TermsPage'

export async function generateMetadata() {
  return meta('/terms')
}

export default async function Terms() {
  const site = await getSite()
  return (
    <>
      <TermsPage site={site} />
      <PageSchema page="/terms" site={site} />
    </>
  )
}
