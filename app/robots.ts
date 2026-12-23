import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { getPublishedPosts, getSite } from '@/backend/cms'
import { marketingDocument } from '@/backend/marketing'
import { origin } from '@/backend/seo'
import { crawlExclusions, publicPages } from '@/shared/page-meta'

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection()
  const sitemap = new URL('/sitemap.xml', origin).href
  if (!process.env.SITE_URL) return { rules: { userAgent: '*', disallow: '/' }, sitemap }
  const [site, posts, { value }] = await Promise.all([getSite(), getPublishedPosts(), marketingDocument()])
  const paths = publicPages(site, posts).map(page => page.path)
  return {
    rules: { userAgent: '*', disallow: crawlExclusions(paths, value, origin.origin) },
    sitemap,
  }
}
