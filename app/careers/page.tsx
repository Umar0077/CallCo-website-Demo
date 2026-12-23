import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import CareersPage from '@/frontend/careers/CareersPage'

export async function generateMetadata() {
  return meta('/careers')
}

export default async function Careers() {
  const site = await getSite()
  return (
    <>
      <CareersPage site={site} />
      <PageSchema page="/careers" site={site} />
    </>
  )
}
