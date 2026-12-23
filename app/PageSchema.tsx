import { origin, pageInfo } from '@/backend/seo'
import type { Post } from '@/shared/blog'
import type { Site } from '@/shared/content'
import type { PagePath } from '@/shared/marketing'

function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}

const publisher = { '@id': new URL('/#organization', origin).href }
const blog = { '@id': new URL('/blog#blog', origin).href }

export async function PageSchema({ page, site }: { page: PagePath | Post; site: Site }) {
  const info = await pageInfo(site, page)
  if (info.schema === 'off') return null
  if (page === '/') {
    return info.schema === 'auto'
      ? <JsonLd data={{ '@type': 'WebSite', name: site.name, url: info.address, publisher }} />
      : null
  }

  const trail = [{ name: 'Home', item: new URL('/', origin).href }]
  if (typeof page !== 'string') trail.push({ name: 'Blog', item: new URL('/blog', origin).href })
  trail.push({ name: info.label, item: info.address })

  return (
    <>
      <JsonLd data={{
        '@type': 'BreadcrumbList',
        itemListElement: trail.map((link, index) => ({
          '@type': 'ListItem', position: index + 1, ...link,
        })),
      }} />
      {info.schema === 'auto' && typeof page === 'string' && page !== '/blog' && (
        <JsonLd data={{
          '@type': page === '/about' ? 'AboutPage' : page === '/contact' ? 'ContactPage' : 'WebPage',
          name: info.title,
          description: info.description,
          url: info.url,
          publisher,
        }} />
      )}
      {info.schema === 'auto' && page === '/services' && site.services.map((service, index) => {
        const url = info.address + '#service-' + index
        return <JsonLd key={url} data={{
          '@type': 'Service',
          '@id': url,
          url,
          name: service.title,
          description: service.details,
          provider: publisher,
        }} />
      })}
      {info.schema === 'auto' && page === '/blog' && <JsonLd data={{
        '@type': 'Blog', ...blog, name: site.name + ' Blog', url: info.url, publisher,
      }} />}
      {info.schema === 'auto' && typeof page !== 'string' && <JsonLd data={{
        '@type': 'BlogPosting',
        '@id': info.address + '#article',
        url: info.url,
        mainEntityOfPage: info.url,
        isPartOf: blog,
        headline: page.title,
        description: page.summary,
        articleSection: page.category,
        image: info.image.url,
        dateModified: info.modified,
        publisher,
      }} />}
    </>
  )
}
