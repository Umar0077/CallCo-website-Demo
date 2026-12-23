import { PageSchema } from '@/app/PageSchema'
import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import ContactPage from '@/frontend/contact/ContactPage'

export async function generateMetadata() {
  return meta('/contact')
}

export default async function Contact() {
  const site = await getSite()
  return (
    <>
      <ContactPage site={site} />
      <PageSchema page="/contact" site={site} />
    </>
  )
}
