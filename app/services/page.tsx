import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import ServicesPage from '@/frontend/services/ServicesPage'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/services',
    'Call center and outsourcing services',
    `Explore how ${site.name} in ${site.city}, ${site.country} can help with customer engagement, outbound calling and business process outsourcing.`,
  )
}

export default async function Services() {
  return <ServicesPage site={await getSite()} />
}
