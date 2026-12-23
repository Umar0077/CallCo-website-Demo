import type { Site } from './content'
import { coverPhoto, type Post } from './blog'
import type { Marketing, PagePath } from './marketing'
import { validCanonical } from './page-settings'

export type SeoPath = PagePath | `/blog/${string}`
export type SeoArticle = Pick<Post, 'slug' | 'title' | 'summary' | 'cover' | 'updatedAt'> & { published?: boolean }

// The admin preview and public routes share these defaults. Titles omit the site name.
export function pageDefaults(site: Site) {
  const { name, partner, city, country, founded } = site
  return [
    {
      path: '/',
      label: 'Home',
      title: `Call center & BPO services in ${city}, ${country}`,
      description: `${name} helps businesses answer customer questions, make outbound calls and coordinate follow-up from our call center in ${city}, ${country}.`,
    },
    {
      path: '/about',
      label: 'About',
      title: `About our ${city} call center`,
      description: `Founded in ${founded} and powered by ${partner}, ${name} is based in ${city}. Learn about our campaigns and the skills we look for in new agents.`,
    },
    {
      path: '/services',
      label: 'Services',
      title: 'Customer support & outbound calling services',
      description: `Plan customer support, outbound calls and business process outsourcing with ${name} in ${city}. Tell us what your customers need before and after a call.`,
    },
    {
      path: '/campaigns',
      label: 'Campaigns',
      title: 'Healthcare & insurance call center campaigns',
      description: `Explore ${name}’s experience with ACA, Medicare and final expense calls, Amazon virtual assistance and recruitment support. Ask about availability.`,
    },
    {
      path: '/careers',
      label: 'Careers',
      title: `Call center careers in ${city}`,
      description: `Check for open call center jobs in ${city} or send your résumé to ${name} for future roles in customer service, sales and outreach.`,
    },
    {
      path: '/blog',
      label: 'Blog',
      title: 'Call center guides for agents and teams',
      description: `Read practical guides from ${name} on handling customer calls, planning outreach campaigns and preparing for your first customer service interview.`,
    },
    {
      path: '/contact',
      label: 'Contact',
      title: `Contact our ${city} office`,
      description: `Call, email or message ${name} on WhatsApp to discuss a campaign. Find our office in ${city}, ${country}, or send a service inquiry online.`,
    },
    {
      path: '/privacy',
      label: 'Privacy Policy',
      title: 'Privacy Policy',
      description: `Learn how ${name} handles website inquiries, job applications and résumés, how long we keep your information and how to request changes or deletion.`,
    },
    {
      path: '/terms',
      label: 'Terms and Conditions',
      title: 'Terms and Conditions',
      description: `Read the terms for using the ${name} website, asking about campaign availability, submitting an inquiry and applying for a job.`,
    },
  ] satisfies { path: PagePath; label: string; title: string; description: string }[]
}

export function pageTitle(title: string, name: string) {
  return title === name || title.endsWith(' | ' + name) ? title : `${title} | ${name}`
}

export function articleDefaults(post: SeoArticle) {
  return {
    path: `/blog/${post.slug}` as const,
    label: post.title,
    title: post.title,
    description: post.summary,
    cover: post.cover,
    slug: post.slug,
    updatedAt: post.updatedAt,
  }
}

// Only published paths are eligible for the generated crawler files.
export function publicPages(site: Site, posts: SeoArticle[]) {
  return [...pageDefaults(site), ...posts.filter(post => post.published !== false).map(articleDefaults)]
}

export function pageRules(path: SeoPath, settings: Marketing, origin: string) {
  const entry = settings.pages[path]
  const { robots } = settings
  const article = path.startsWith('/blog/')
  const address = new URL(path, origin).href
  const canonical = entry?.canonical?.trim()
  const url = canonical && validCanonical(canonical) ? new URL(canonical, origin).href : address
  const noindex = !!(entry?.noindex || (article && robots?.noindexArticles))
  // Crawlers need to be able to fetch a page to see its noindex directive.
  const blocked = !noindex && path !== '/' && !!robots?.disallow?.includes(path)
  const inSitemap = !noindex && !blocked && url === address && !entry?.excludeFromSitemap &&
    !(article && robots?.excludeArticles)
  const schema = article && robots?.disableArticleSchema ? 'off' : entry?.schema || 'auto'
  return { address, url, noindex, nofollow: !!entry?.nofollow, blocked, inSitemap, schema }
}

export function resolvePage(site: Site, page: ReturnType<typeof publicPages>[number], settings: Marketing, origin: string) {
  const entry = settings.pages[page.path]
  const title = pageTitle(entry?.title.trim() || page.title, site.name)
  const description = entry?.description.trim() || page.description
  const { gallery } = site
  const galleryIndex: Record<string, number> = { '/careers': 0, '/about': 1, '/blog': 1 }
  const cover = 'slug' in page ? coverPhoto(page, gallery) : undefined
  // Uploaded images can disappear from the public gallery. Fall back to a live image.
  const photo = gallery.find(item => item.src === entry?.ogImage)?.src ??
    cover ?? gallery[galleryIndex[page.path] ?? 2].src
  return {
    ...pageRules(page.path, settings, origin),
    label: page.label,
    title,
    description,
    ogTitle: entry?.ogTitle?.trim() || title,
    ogDescription: entry?.ogDescription?.trim() || description,
    image: { url: new URL(photo, origin).href, alt: gallery.find(item => item.src === photo)?.alt },
    modified: 'updatedAt' in page && page.updatedAt ? new Date(page.updatedAt).toISOString() : undefined,
  }
}

export function crawlExclusions(paths: SeoPath[], settings: Marketing, origin: string) {
  const { robots } = settings
  const disallow = ['/api/', '/admin']
  if (robots?.blockCampaignLinks) disallow.push('/go/')
  if (robots?.blockTrackingParameters) disallow.push('/*?*utm_*')
  for (const path of paths) {
    // An exact match on /blog must not inadvertently block its articles.
    if (pageRules(path, settings, origin).blocked) disallow.push(path + '$', path + '?')
  }
  return disallow
}
