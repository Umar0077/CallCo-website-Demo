import { getSite } from '@/backend/cms'
import { meta } from '@/backend/seo'
import ContactPage from '@/frontend/contact/ContactPage'
import { brandName } from '@/shared/public-site'

export async function generateMetadata() {
  const site = await getSite()
  return meta(
    '/contact',
    `Contact our ${site.city} office`,
    `Discuss customer engagement, outreach and BPO services with ${brandName(site)}. Send a message, call, use WhatsApp or find our office in ${site.city}.`,
  )
}

export default async function Contact() {
  return <ContactPage site={await getSite()} />
}
