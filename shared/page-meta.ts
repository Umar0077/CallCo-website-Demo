import type { Site } from './content'
import { brandName } from './public-site'
import { coverPhoto, type Post } from './blog'
import type { Marketing, PagePath } from './marketing'
import { validCanonical } from './page-settings'

export type SeoPath = PagePath | `/blog/${string}`
export type SeoArticle = Pick<Post, 'slug' | 'title' | 'summary' | 'cover' | 'updatedAt'> & { published?: boolean }

// The admin preview and public routes share these defaults. Explicit editorial titles keep the site’s title template.
export function pageDefaults(site: Site) {
  const { name, partner, city } = site
  const brand = brandName(site)
  return [
    {
      path: '/',
      label: 'Home',
      title: `Call Center in ${city} for U.S. Campaigns – ${name}`,
      description: `Meet the ${city} team supporting U.S. customer calls, outbound outreach and follow-ups. Discuss a campaign or explore careers at ${brand}.`,
    },
    {
      path: '/about',
      label: 'About',
      title: `About ${name} – Our Team in ${city}`,
      description: `Get to know ${name}, powered by ${partner}. See how our ${city} team approaches customer conversations and life between calls.`,
    },
    {
      path: '/services',
      label: 'Services',
      title: `Customer Support and Outbound Calling – ${name}`,
      description: `Explore customer engagement, outbound calling and back-office support. See example handovers and learn what to include in your campaign brief.`,
    },
    {
      path: '/campaigns',
      label: 'Campaigns',
      title: `Healthcare and Insurance Campaigns – ${name}`,
      description: `See how ${brand} can support ACA, Medicare, final expense and hospital indemnity enquiries, plus recruitment and virtual assistance.`,
    },
    {
      path: '/careers',
      label: 'Careers',
      title: `Call Center Careers in ${city} – ${name}`,
      description: `Compare calling, sales, HR and virtual assistant roles at ${brand}. Check current availability and register your interest in future positions.`,
    },
    {
      path: '/blog',
      label: 'Blog',
      title: `Call Center Guides for Agents and Managers – ${name}`,
      description: `Practise a mock call, plan a callback campaign or improve a handover with practical guides for agents, applicants and managers.`,
    },
    {
      path: '/contact',
      label: 'Contact',
      title: `Contact ${name} – Rehmanabad, ${city}`,
      description: `Send a campaign brief, contact recruitment on WhatsApp or find our office near Rehmanabad Metro Station on Murree Road in ${city}.`,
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
  return title.toLowerCase().includes(name.toLowerCase()) ? title : `${title} | ${name}`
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
