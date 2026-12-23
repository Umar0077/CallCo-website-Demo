import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { origin } from '@/backend/seo'
import { pageRules, publicPages } from '@/shared/page-meta'
import { getPublishedPosts, getSite } from '@/backend/cms'
import { marketingDocument } from '@/backend/marketing'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const [site, posts, { value }] = await Promise.all([getSite(), getPublishedPosts(), marketingDocument()])
  return publicPages(site, posts).flatMap(page => {
    const { inSitemap, url } = pageRules(page.path, value, origin.origin)
    if (!inSitemap) return []
    const lastModified = 'updatedAt' in page && page.updatedAt ? new Date(page.updatedAt) : undefined
    return [{ url, lastModified }]
  })
}
