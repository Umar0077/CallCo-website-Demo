import { origin } from '@/lib/seo'
import { nav } from '@/lib/content'
import { posts } from '@/lib/blog'
export default function sitemap() {
  return [...nav.map((n) => n.href), ...posts.map(p => '/blog/' + p.slug), '/privacy', '/terms'].map((path) => ({
    url: new URL(path, origin).href,
  }))
}
