import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import AboutPage from '@/frontend/about/AboutPage'

export async function generateMetadata() {
  return meta('/about')
}

export default async function About() {
  const site = await getSite()
  return (
    <>
      <AboutPage site={site} />
      <PageSchema page="/about" site={site} />
    </>
  )
}
