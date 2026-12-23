import 'server-only'
import { z } from 'zod'
import type {
  AnalyticsMetrics, AnalyticsReport, GoogleProperties, GoogleReports, ReportDays, SearchReport,
} from '@/shared/google'

const sitesEndpoint = 'https://www.googleapis.com/webmasters/v3/sites'
const analyticsEndpoint = 'https://analyticsadmin.googleapis.com/v1beta/accountSummaries'
const timeout = 12_000

class GoogleError extends Error {}

function failure(error: unknown) {
  return error instanceof GoogleError ? error.message : 'Google could not complete this request. Try again later.'
}

// Only these fixed Google hosts receive the bearer token. Never forward a redirect
// or echo a provider error body, which can include private account information.
async function google(url: string, token: string, signal: AbortSignal, method = 'GET', body?: object) {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal,
    cache: 'no-store',
    redirect: 'error',
  })
  if (response.ok) return response
  if (response.status === 401) throw new GoogleError('Reconnect your Google account and try again.')
  if (response.status === 403)
    throw new GoogleError('Google denied access. Check your permissions and that the API is enabled.')
  if (response.status === 404)
    throw new GoogleError('Google could not find this property. Check your selection.')
  if (response.status === 429)
    throw new GoogleError('Google’s request limit has been reached. Try again later.')
  throw new GoogleError('Google could not complete this request. Try again later.')
}

// Keep either service useful when the other is unavailable or not selected.
async function result<T>(task: Promise<T> | null) {
  try {
    return { value: await task }
  } catch (error) {
    return { value: null, error: failure(error) }
  }
}

const accountsSchema = z.object({
  accountSummaries: z.array(z.object({
    propertySummaries: z.array(z.object({
      property: z.string(), displayName: z.string().optional(),
    })).optional(),
  })).optional(),
  nextPageToken: z.string().optional(),
})

async function analyticsProperties(token: string, signal: AbortSignal) {
  const properties = new Map<string, string>()
  const url = new URL(analyticsEndpoint)
  url.searchParams.set('pageSize', '200')
  for (let page = 0; page < 10; page++) {
    const response = await google(url.href, token, signal)
    const data = accountsSchema.parse(await response.json())
    for (const account of data.accountSummaries ?? []) {
      for (const entry of account.propertySummaries ?? []) {
        const id = /^properties\/(\d+)$/.exec(entry.property)?.[1]
        if (id) properties.set(id, entry.displayName || id)
      }
    }
    if (!data.nextPageToken) return Array.from(properties, ([id, name]) => ({ id, name }))
    url.searchParams.set('pageToken', data.nextPageToken)
  }
  throw new GoogleError('Too many accounts to list. Connect an account with fewer properties.')
}

function webUrl(value: string) {
  if (!/^https?:\/\//i.test(value) || !URL.canParse(value)) return
  const url = new URL(value)
  if (!url.username && !url.password && !url.hash && !url.search) return url
}

function validSite(value: string) {
  return /^sc-domain:[a-z0-9.-]+$/i.test(value) || Boolean(webUrl(value))
}

const sitesSchema = z.object({
  siteEntry: z.array(z.object({ siteUrl: z.string(), permissionLevel: z.string() })).optional(),
})

async function searchProperties(token: string, signal: AbortSignal) {
  const response = await google(sitesEndpoint, token, signal)
  const data = sitesSchema.parse(await response.json())
  const sites = new Set<string>()
  const ownedSites = new Set<string>()
  for (const { siteUrl, permissionLevel } of data.siteEntry ?? []) {
    if (!validSite(siteUrl)) continue
    if (permissionLevel === 'siteOwner') ownedSites.add(siteUrl)
    if (['siteOwner', 'siteFullUser', 'siteRestrictedUser'].includes(permissionLevel)) sites.add(siteUrl)
  }
  return { sites: [...sites], ownedSites: [...ownedSites] }
}

export async function googleProperties(accessToken: string): Promise<GoogleProperties> {
  const signal = AbortSignal.timeout(timeout)
  const [analytics, search] = await Promise.all([
    result(accessToken ? analyticsProperties(accessToken, signal) : null),
    result(accessToken ? searchProperties(accessToken, signal) : null),
  ])
  return {
    analytics: analytics.value ?? [],
    sites: search.value?.sites ?? [],
    ownedSites: search.value?.ownedSites ?? [],
    ...(analytics.error && { analyticsError: analytics.error }),
    ...(search.error && { searchError: search.error }),
  }
}

const metric = z.object({ value: z.string().regex(/^\d+$/).transform(Number).pipe(z.int().nonnegative()) })
const analyticsRows = z.array(z.object({
  dimensionValues: z.array(z.object({ value: z.string().optional() })).optional(),
  metricValues: z.tuple([metric, metric, metric]),
})).max(90)
type AnalyticsRow = z.infer<typeof analyticsRows>[number]

function counts(row?: AnalyticsRow): AnalyticsMetrics {
  if (!row) return { visitors: 0, views: 0, sessions: 0 }
  const [visitors, views, sessions] = row.metricValues
  return { visitors: visitors.value, views: views.value, sessions: sessions.value }
}

async function analyticsReport(token: string, id: string, days: ReportDays, signal: AbortSignal): Promise<AnalyticsReport> {
  if (!/^\d{1,20}$/.test(id)) throw new GoogleError('Select a valid Google Analytics property.')
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${id}:batchRunReports`
  // Distinct visitors cannot be added across days or breakdowns. Request totals
  // independently, alongside the other four reports allowed in a single batch.
  const requests = ['', 'date', 'sessionSourceMedium', 'deviceCategory', 'country'].map(name => ({
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'yesterday' }],
    metrics: [{ name: 'totalUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }],
    dimensionFilter: { filter: { fieldName: 'platform', stringFilter: { matchType: 'EXACT', value: 'web' } } },
    dimensions: name ? [{ name }] : [],
    orderBys: name === 'date'
      ? [{ dimension: { dimensionName: 'date' } }]
      : [{ metric: { metricName: 'totalUsers' }, desc: true }],
    limit: String(!name ? 1 : name === 'date' ? days : 10),
  }))
  const response = await google(url, token, signal, 'POST', { requests })
  const schema = z.object({ reports: z.array(z.object({ rows: analyticsRows.default([]) })).length(5) })
  const [total, daily, sources, devices, countries] = schema.parse(await response.json()).reports
  const breakdown = ({ rows }: typeof sources) => rows.map(row => ({
    name: row.dimensionValues?.[0]?.value || '(not set)', ...counts(row),
  }))
  return {
    ...counts(total.rows[0]),
    daily: daily.rows.map(row => {
      const raw = row.dimensionValues?.[0]?.value ?? ''
      const date = z.iso.date().parse(raw.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'))
      return { date, ...counts(row) }
    }),
    sources: breakdown(sources), devices: breakdown(devices), countries: breakdown(countries),
  }
}

const searchRows = z.object({
  rows: z.array(z.object({
    keys: z.array(z.string()).optional(),
    clicks: z.number().nonnegative(), impressions: z.number().nonnegative(),
    ctr: z.number().min(0).max(1), position: z.number().nonnegative(),
  })).max(90).default([]),
})

async function searchReport(token: string, site: string, days: ReportDays, signal: AbortSignal): Promise<SearchReport> {
  if (!validSite(site)) throw new GoogleError('Select a valid Search Console property.')
  const url = sitesEndpoint + '/' + encodeURIComponent(site) + '/searchAnalytics/query'
  // Search Console interprets date boundaries in Pacific time, including across DST changes.
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date())
  const ago = (n: number) => new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10)
  async function rows(dimensions: string[], rowLimit: number) {
    const response = await google(url, token, signal, 'POST', {
      startDate: ago(days), endDate: ago(1), type: 'web', dataState: 'final', dimensions, rowLimit,
    })
    return searchRows.parse(await response.json()).rows
  }
  // Query reports exclude anonymized terms. Use the ungrouped response for all totals and averages.
  const [summary, daily, keywords] = await Promise.all([rows([], 1), rows(['date'], days), rows(['query'], 20)])
  const total = summary[0]
  return {
    clicks: total?.clicks ?? 0, impressions: total?.impressions ?? 0,
    ctr: total?.ctr ?? 0, position: total?.position ?? 0,
    daily: daily.map(({ keys, ...metrics }) => ({ date: z.iso.date().parse(keys?.[0]), ...metrics })),
    keywords: keywords.map(({ keys, ...metrics }) => ({ query: z.string().parse(keys?.[0]), ...metrics })),
  }
}

export async function googleReports(
  accessToken: string, propertyId: string, siteUrl: string, days: ReportDays,
): Promise<GoogleReports> {
  const signal = AbortSignal.timeout(timeout)
  const [analytics, search] = await Promise.all([
    result(accessToken && propertyId ? analyticsReport(accessToken, propertyId, days, signal) : null),
    result(accessToken && siteUrl ? searchReport(accessToken, siteUrl, days, signal) : null),
  ])
  return {
    days, analytics: analytics.value, search: search.value,
    ...(analytics.error && { analyticsError: analytics.error }),
    ...(search.error && { searchError: search.error }),
  }
}

export async function submitSitemap(accessToken: string, siteUrl: string, sitemapUrl: string): Promise<void> {
  const sitemap = webUrl(sitemapUrl)
  const prefix = webUrl(siteUrl)
  const domain = siteUrl.slice('sc-domain:'.length).toLowerCase()
  const matches = sitemap && validSite(siteUrl) && (prefix
    ? sitemap.origin === prefix.origin && sitemap.pathname.startsWith(prefix.pathname)
    : sitemap.hostname === domain || sitemap.hostname.endsWith('.' + domain))
  if (!matches) throw new GoogleError('Select the Search Console property that contains this sitemap.')
  if (!accessToken) throw new GoogleError('Connect your Google account first.')
  try {
    const url = sitesEndpoint + '/' + encodeURIComponent(siteUrl) + '/sitemaps/' + encodeURIComponent(sitemapUrl)
    await google(url, accessToken, AbortSignal.timeout(timeout), 'PUT')
  } catch (error) {
    throw new GoogleError(failure(error))
  }
}
