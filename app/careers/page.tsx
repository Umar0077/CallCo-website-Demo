import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import CareersPage from '@/frontend/careers/CareersPage'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/careers',
    `Call center careers in ${site.city}`,
    `Explore call center jobs in ${site.city} and register your interest in ACA calling, customer support, remote work or night shifts with ${site.name}.`,
  )
}

export default async function Careers() {
  return <CareersPage site={await getSite()} />
}
