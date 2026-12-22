import { origin } from '@/backend/seo'
export default function robots() {
  return {
    rules: { userAgent: '*', disallow: process.env.SITE_URL ? ['/api/', '/admin'] : ['/'] },
    sitemap: new URL('/sitemap.xml', origin).href,
  }
}
