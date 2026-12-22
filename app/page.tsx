import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import HomePage from '@/frontend/home/HomePage'

export async function generateMetadata() {
  const site = await getSite()
  return meta('/', `${site.name} | Call center & BPO services in ${site.city}`, site.home.description)
}

export default async function Home() {
  return <HomePage site={await getSite()} />
}
