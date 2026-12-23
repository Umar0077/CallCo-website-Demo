import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import HomePage from '@/frontend/home/HomePage'

export async function generateMetadata() {
  return meta('/')
}

export default async function Home() {
  const site = await getSite()
  return (
    <>
      <HomePage site={site} />
      <PageSchema page="/" site={site} />
    </>
  )
}
