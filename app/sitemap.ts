import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { origin } from '@/backend/seo'
import { nav } from '@/shared/public-site'
import { getPublishedPosts } from '@/backend/cms'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const posts = await getPublishedPosts()
  return [...nav.map((n) => n.href), ...posts.map(p => '/blog/' + p.slug), '/privacy', '/terms'].map((path) => ({
    url: new URL(path, origin).href,
  }))
}
