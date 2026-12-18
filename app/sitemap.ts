import { origin } from '@/lib/seo'
import { nav } from '@/lib/content'
export default function sitemap() {
  return [...nav.map((n) => n.href), '/privacy', '/terms'].map((path) => ({
    url: new URL(path, origin).href,
  }))
}
