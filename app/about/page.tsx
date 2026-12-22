import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import AboutPage from '@/frontend/about/AboutPage'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/about',
    `About ${brandName(site)} in ${site.city}`,
    `Get to know ${site.name}, powered by ${site.partner}. Learn about our call center in ${site.city} and the people behind our customer engagement work.`,
  )
}

export default async function About() {
  return <AboutPage site={await getSite()} />
}
