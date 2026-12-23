import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import ServicesPage from '@/frontend/services/ServicesPage'

export async function generateMetadata() {
  return meta('/services')
}

export default async function Services() {
  const site = await getSite()
  return (
    <>
      <ServicesPage site={site} />
      <PageSchema page="/services" site={site} />
    </>
  )
}
