import { z } from 'zod'
import { articlePath, robotsSettings, snippet } from './page-settings'

// Campaign names are public labels, never free-form form contents.
export const utmPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/
export const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign'] as const
const utm = z.string().trim().regex(utmPattern, 'Use 1–64 letters, digits, underscores or hyphens.')
const sitePath = z.enum(['/', '/about', '/blog', '/services', '/campaigns', '/careers', '/contact', '/privacy', '/terms'])
const pagePath = z.union([sitePath, articlePath])
const redirectRule = z.strictObject({
  from: z.string().trim().max(200).regex(/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/, 'Use a path like /old-services with no query string.')
    .refine(path => !/^\/(?:admin|api|go|_next|media|images)(?:\/|$)/i.test(path) && !sitePath.safeParse(path).success,
      'Use an unused public path outside reserved sections.'),
  to: pagePath,
  permanent: z.boolean(),
})
export const campaignLink = z.strictObject({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits and single hyphens.').max(64),
  path: sitePath,
  utm_source: utm,
  utm_medium: utm,
  utm_campaign: utm,
})

export const marketingSchema = z.strictObject({
  measurementId: z.string().trim().toUpperCase().regex(/^(?:G-[A-Z0-9]{6,20})?$/, 'Enter the web stream measurement ID starting with G-.'),
  tracking: z.boolean().default(false),
  mode: z.enum(['ga4','gtm']).default('ga4'),
  containerId: z.string().trim().toUpperCase().regex(/^(?:GTM-[A-Z0-9]{4,20})?$/, 'Enter the container ID starting with GTM-.').default(''),
  propertyId: z.string().trim().regex(/^(?:[1-9]\d{0,19})?$/).default(''),
  searchSite: z.string().trim().max(300).default(''),
  verification: z.string().trim().regex(/^(?:[a-zA-Z0-9_-]{15,150})?$/, 'Enter the content value from the Search Console HTML tag.'),
  pages: z.partialRecord(pagePath, snippet),
  robots: robotsSettings.optional(),
  redirects: z.array(redirectRule).max(200).default([]),
  links: z.array(campaignLink).max(100),
}).refine(({ measurementId, tracking, mode, containerId }) => !tracking || !!(mode === 'gtm' ? containerId : measurementId), {
  message: 'Enter the ID for your selected tracking method before enabling tracking.',
}).refine(({ redirects }) => {
  const sources = new Set(redirects.map(item => item.from))
  return sources.size === redirects.length && !redirects.some(item => sources.has(item.to))
}, {
  message: 'Use unique source paths and link directly to the final page.',
}).refine(({ links }) => new Set(links.map(link => link.slug)).size === links.length, {
  message: 'Each campaign link needs a unique short address.',
})

export type Marketing = z.infer<typeof marketingSchema>
export type CampaignLink = z.infer<typeof campaignLink>
export type PagePath = CampaignLink['path']
export const marketingUpdate = z.strictObject({
  revision: z.number().int().nonnegative(),
  marketing: marketingSchema,
})

export function destination(link: CampaignLink, base: string) {
  const url = new URL(link.path, base)
  for (const key of utmKeys) url.searchParams.set(key, link[key])
  return url
}
