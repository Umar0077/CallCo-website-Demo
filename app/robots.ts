import { origin } from '@/lib/seo'
export default function robots() {
  return {
    rules: { userAgent: '*', disallow: process.env.SITE_URL ? ['/api/'] : ['/'] },
    sitemap: new URL('/sitemap.xml', origin).href,
  }
}
