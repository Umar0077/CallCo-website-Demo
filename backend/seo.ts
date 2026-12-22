import 'server-only'
import type { Metadata } from 'next'
import { getSite } from './cms'

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const origin = new URL(
  process.env.SITE_URL || (productionHost ? `https://${productionHost}` : 'http://localhost:3000'),
)
export async function meta(path: string, title: string, description: string): Promise<Metadata> {
  const site = await getSite()
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, type: 'website', url: path, images: [site.gallery[2].src] },
  }
}
