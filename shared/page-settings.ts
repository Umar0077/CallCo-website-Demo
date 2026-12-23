import { z } from 'zod'

// The admin editor uses the same CSP-compatible interpreter as the public forms.
if (typeof window !== 'undefined') z.config({ jitless: true })

export const articlePath = z.templateLiteral(['/blog/', z.string()]).refine(
  path => path.length <= 116 && /^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path),
  'Choose a valid article path.',
)
const sectionPath = /^\/(?:about|blog|services|campaigns|careers|contact|privacy|terms)$/
const publicPath = (value: string) => sectionPath.test(value) || articlePath.safeParse(value).success

// A canonical can refer to an original on another site. Never fetch a user-supplied URL.
export function validCanonical(value: string) {
  if (!value || value === '/' || publicPath(value)) return true
  if (!/^https:\/\/[^/]/i.test(value) || /[\s\\?#<>"\u0000-\u001f]/.test(value)) return false
  try {
    const url = new URL(value)
    return !url.username && !url.password && !url.port && url.hostname.includes('.') &&
      !/^\/(?:admin|api|go|_next)(?:\/|$)/i.test(decodeURIComponent(url.pathname))
  } catch {
    return false
  }
}

export const snippet = z.strictObject({
  title: z.string().trim().max(110),
  description: z.string().trim().max(320),
  focusKeywords: z.string().trim().max(240).optional(),
  canonical: z.string().trim().max(1024).refine(validCanonical,
    'Enter a public page path or a full HTTPS address without credentials, parameters or fragments.').optional(),
  ogTitle: z.string().trim().max(140).optional(),
  ogDescription: z.string().trim().max(320).optional(),
  ogImage: z.string().trim().max(200).regex(
    /^(?:\/images\/[a-z0-9_-]+\.(?:webp|avif|png|jpe?g)|\/media\/[a-f0-9]{64}\.webp)?$/i,
    'Choose a public gallery image.',
  ).optional(),
  schema: z.enum(['auto', 'breadcrumbs', 'off']).optional(),
  noindex: z.boolean().optional(),
  nofollow: z.boolean().optional(),
  excludeFromSitemap: z.boolean().optional(),
})

export const robotsSettings = z.strictObject({
  // Each rule applies to a known public page. The homepage, admin and API rules stay protected.
  disallow: z.array(z.string().refine(publicPath, 'Select a page other than the homepage.')).max(500).optional(),
  blockCampaignLinks: z.boolean().optional(),
  blockTrackingParameters: z.boolean().optional(),
  noindexArticles: z.boolean().optional(),
  excludeArticles: z.boolean().optional(),
  disableArticleSchema: z.boolean().optional(),
})

export type PageSettings = z.infer<typeof snippet>
export type RobotsSettings = z.infer<typeof robotsSettings>
