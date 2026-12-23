import { expect, test, type Page } from '@playwright/test'
import { posts, site } from '../content/defaults'
import { marketingSchema } from '../shared/marketing'
import { crawlExclusions, pageDefaults, pageRules, pageTitle, publicPages, resolvePage } from '../shared/page-meta'
import { articlePath, robotsSettings, snippet } from '../shared/page-settings'
import { stubOfficeMap } from './office-map'

// Crawlers should receive complete metadata and structured data without executing JavaScript.
test.use({ javaScriptEnabled: false, userAgent: 'Twitterbot/1.0' })

const origin = 'https://example.org'
const defaults = { measurementId: '', verification: '', links: [], pages: {} }
const blank = { title: '', description: '' }

test('settings reject unsafe canonical URLs, image sources and crawler directives', () => {
  for (const canonical of ['//example.org', '/admin', 'javascript:void(0)', 'https://user:pw@example.org',
    'https://example.org/contact?utm_source=ad', 'https://example.org/blog#story', '/blog/../api']) {
    expect(snippet.safeParse({ ...blank, canonical }).success, canonical).toBe(false)
  }
  expect(snippet.safeParse({ ...blank, ogImage: 'https://example.org/custom.jpg' }).success).toBe(false)
  expect(snippet.safeParse({ ...blank, schema: '<script>' }).success).toBe(false)
  for (const path of ['/', '/blog/', '/api/', '/_next/', '/about\nDisallow: /', '/admin', '/blog/*']) {
    expect(robotsSettings.safeParse({ disallow: [path] }).success, path).toBe(false)
  }
  expect(articlePath.safeParse('/blog/support-calls').success).toBe(true)
  expect(marketingSchema.safeParse({ ...defaults, pages: { '/blog/bad/slug': blank } }).success).toBe(false)
})

test('settings apply article overrides, keep editorial keywords private and select a public image', () => {
  const post = posts[0]
  const [article] = publicPages(site, [post]).filter(page => 'slug' in page)
  const settings = marketingSchema.parse({ ...defaults, pages: {
    [article.path]: {
      ...blank, title: 'Call transfers', focusKeywords: 'editorial phrase', canonical: '/services',
      ogTitle: 'For the next agent', ogDescription: 'Read the handover guide.',
      ogImage: site.gallery[1].src, schema: 'breadcrumbs', nofollow: true,
    },
  } })
  const info = resolvePage(site, article, settings, origin)
  expect(info).toMatchObject({
    title: 'Call transfers | ' + site.name, description: post.summary, url: origin + '/services',
    ogTitle: 'For the next agent', ogDescription: 'Read the handover guide.', schema: 'breadcrumbs',
    image: { url: origin + site.gallery[1].src }, nofollow: true, noindex: false, inSitemap: false,
  })
  expect(JSON.stringify(info)).not.toContain('editorial phrase')
})

test('settings keep drafts private and give noindex precedence over crawl blocks', () => {
  const settings = marketingSchema.parse({ ...defaults, pages: {
    '/about': { ...blank, noindex: true },
    '/terms': { ...blank, excludeFromSitemap: true },
    '/contact': { ...blank, canonical: origin + '/contact' },
  }, robots: {
    disallow: ['/blog', '/about', '/blog/draft'], blockCampaignLinks: true, blockTrackingParameters: true,
  } })
  const pages = publicPages(site, [posts[0], { ...posts[1], slug: 'draft', published: false }])
  const paths = pages.map(page => page.path)
  const sitemap = paths.filter(path => pageRules(path, settings, origin).inSitemap)
  expect(sitemap).toContain('/contact')
  expect(sitemap).toContain('/blog/' + posts[0].slug)
  for (const path of ['/about', '/blog', '/blog/draft', '/terms']) expect(sitemap).not.toContain(path)
  expect(crawlExclusions(paths, settings, origin)).toEqual(['/api/', '/admin', '/go/', '/*?*utm_*', '/blog$', '/blog?'])
  expect(pageRules('/about', settings, origin)).toMatchObject({ noindex: true, blocked: false })
})

async function readPage(page: Page, path: string) {
  const response = await page.goto(path + '?utm_source=search&utm_medium=test&utm_campaign=launch')
  expect(response?.status()).toBe(200)
  await expect(page.locator('main h1')).toBeVisible()
  const canonical = new URL((await page.locator('head link[rel="canonical"]').getAttribute('href'))!)
  expect(canonical.pathname).toBe(path)
  expect(canonical.search).toBe('')

  const title = await page.title()
  expect(title.split(site.name)).toHaveLength(2)
  const description = await page.locator('head meta[name="description"]').getAttribute('content')
  const og = (name: string) => page.locator(`head meta[property="og:${name}"]`)
  const twitter = (name: string) => page.locator(`head meta[name="twitter:${name}"]`)
  expect(new URL((await og('url').getAttribute('content'))!).href).toBe(canonical.href)
  await expect(og('site_name')).toHaveAttribute('content', site.name)
  await expect(twitter('card')).toHaveAttribute('content', 'summary_large_image')
  const image = new URL((await og('image').getAttribute('content'))!)
  expect(image.origin).toBe(canonical.origin)
  for (const field of [og, twitter]) {
    await expect(field('title')).toHaveAttribute('content', title)
    await expect(field('description')).toHaveAttribute('content', description!)
    await expect(field('image')).toHaveAttribute('content', image.href)
  }
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
  const data = scripts.map(script => JSON.parse(script))
  const schema = (type: string) => data.find(item => item['@type'] === type)
  const publisher = { '@id': new URL('/#organization', canonical).href }
  expect(schema('Organization')).toMatchObject({ ...publisher, name: site.name })
  return { canonical, title, description, image, data, schema, publisher }
}

test('search and share cards use the public defaults and ignore campaign parameters', async ({ page }) => {
  await stubOfficeMap(page)
  for (const { path, title, description } of pageDefaults(site)) {
    const result = await readPage(page, path)
    expect(result.title).toBe(pageTitle(title, site.name))
    expect(result.description).toBe(description)
    if (path === '/careers') expect(result.schema('JobPosting')).toBeUndefined()
    if (path === '/') {
      const example = page.locator('#conversation')
      for (const text of ['I’m at work', 'Yes, that works', 'Follow-up team to call'])
        await expect(example.getByText(new RegExp(text))).toBeVisible()
      expect(result.schema('WebSite')).toMatchObject({ name: site.name, publisher: result.publisher })
    } else {
      expect(result.schema('BreadcrumbList').itemListElement).toMatchObject([
        { position: 1, name: 'Home' }, { position: 2, item: result.canonical.href },
      ])
    }
    if (path === '/services') {
      const services = result.data.filter(item => item['@type'] === 'Service')
      expect(services).toHaveLength(site.services.length)
      for (const [index, service] of services.entries()) {
        const link = new URL(service.url)
        expect(link.pathname).toBe(path)
        expect(service.provider).toEqual(result.publisher)
        await expect(page.locator(link.hash + ' h2')).toHaveText(service.name)
        expect(service.description).toBe(site.services[index].details)
      }
    }
  }
})

test('article cards match the public story, cover and breadcrumb hierarchy', async ({ page }) => {
  const post = posts.find(item => item.slug === 'listening-on-a-call')!
  const { schema, publisher, canonical, image } = await readPage(page, '/blog/' + post.slug)
  expect(image.pathname).toBe(site.gallery[0].src)
  expect(schema('BlogPosting')).toMatchObject({
    headline: post.title, articleSection: post.category, description: post.summary,
    publisher, image: image.href, mainEntityOfPage: canonical.href,
  })
  expect(schema('BlogPosting')).not.toHaveProperty('datePublished')
  expect(schema('BreadcrumbList').itemListElement).toMatchObject([
    { position: 1, name: 'Home' }, { position: 2, name: 'Blog' },
    { position: 3, name: post.title, item: canonical.href },
  ])
  await expect(page.locator('article h1')).toHaveText(post.title)
  await expect(page.locator('article header')).toContainText('Published by ' + site.name)
})
