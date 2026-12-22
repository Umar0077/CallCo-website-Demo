import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { origin } from '@/lib/seo'
import { nav } from '@/lib/content'
import { getPublishedPosts } from '@/lib/cms'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()
  const posts = await getPublishedPosts()
  return [...nav.map((n) => n.href), ...posts.map(p => '/blog/' + p.slug), '/privacy', '/terms'].map((path) => ({
    url: new URL(path, origin).href,
  }))
}
