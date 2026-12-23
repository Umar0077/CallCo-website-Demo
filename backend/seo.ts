import 'server-only'
import type { Metadata } from 'next'
import type { Post } from '@/shared/blog'
import type { Site } from '@/shared/content'
import type { PagePath } from '@/shared/marketing'
import { articleDefaults, pageDefaults, resolvePage } from '@/shared/page-meta'
import { getSite } from './cms'
import { marketingDocument } from './marketing'

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const origin = new URL(
  process.env.SITE_URL || (productionHost ? `https://${productionHost}` : 'http://localhost:3000'),
)

export async function pageInfo(site: Site, page: PagePath | Post) {
  const defaults = typeof page === 'string'
    ? pageDefaults(site).find(item => item.path === page)
    : articleDefaults(page)
  if (!defaults) throw new Error('Missing page metadata for ' + page)
  return resolvePage(site, defaults, (await marketingDocument()).value, origin.origin)
}

export async function meta(page: PagePath | Post): Promise<Metadata> {
  const site = await getSite()
  const info = await pageInfo(site, page)
  const share = { title: info.ogTitle, description: info.ogDescription, images: [info.image] }
  return {
    title: { absolute: info.title },
    description: info.description,
    robots: {
      index: !!process.env.SITE_URL && !info.noindex,
      follow: !!process.env.SITE_URL && !info.nofollow,
    },
    alternates: { canonical: info.url },
    openGraph: {
      ...share,
      siteName: site.name,
      url: info.url,
      ...(typeof page === 'string'
        ? { type: 'website' }
        : { type: 'article', section: page.category, modifiedTime: info.modified }),
    },
    twitter: { ...share, card: 'summary_large_image' },
  }
}
