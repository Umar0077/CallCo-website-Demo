import { expect, test } from '@playwright/test'
import { googleProperties, googleReports, submitSitemap } from '../backend/google-reports'

const original = globalThis.fetch
const token = 'test-bearer'
const site = 'sc-domain:example.com'
const prefix = 'https://www.example.com/'
const sitemap = prefix + 'sitemap.xml'
const searchRoot = 'https://www.googleapis.com/webmasters/v3/sites'
const batch = 'https://analyticsdata.googleapis.com/v1beta/properties/123:batchRunReports'
const summary = { clicks: 3, impressions: 12, ctr: 0.25, position: 4.5 }

function intercept(reply: (url: string, init: RequestInit) => Response) {
  const calls: { url: string; init: RequestInit }[] = []
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input)
    calls.push({ url, init })
    return reply(url, init)
  }
  return calls
}
test.afterEach(() => { globalThis.fetch = original })

test('property discovery follows account pages and separates owners from verified readers', async () => {
  const calls = intercept(url => {
    if (url === searchRoot) return Response.json({ siteEntry: [
      { siteUrl: site, permissionLevel: 'siteOwner' },
      { siteUrl: prefix, permissionLevel: 'siteFullUser' },
      { siteUrl: prefix + 'blog/', permissionLevel: 'siteRestrictedUser' },
      { siteUrl: 'sc-domain:unverified.invalid', permissionLevel: 'siteUnverifiedUser' },
      { siteUrl: 'sc-creator-profile:social.invalid/team', permissionLevel: 'siteOwner' },
    ] })
    const second = new URL(url).searchParams.get('pageToken') === 'second/+'
    return Response.json({
      accountSummaries: [{ propertySummaries: [
        { property: 'properties/123', displayName: 'Website' },
        ...(second ? [{ property: 'properties/234', displayName: 'Blog' }] : []),
      ] }],
      nextPageToken: second ? undefined : 'second/+',
    })
  })
  expect(await googleProperties(token)).toEqual({
    analytics: [{ id: '123', name: 'Website' }, { id: '234', name: 'Blog' }],
    sites: [site, prefix, prefix + 'blog/'], ownedSites: [site],
  })
  expect(calls).toHaveLength(3)
  for (const { url, init } of calls) {
    expect(url).not.toContain(token)
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ' + token)
    expect(init.cache).toBe('no-store')
    expect(init.redirect).toBe('error')
    expect(init.signal).toBeInstanceOf(AbortSignal)
  }
})

test('traffic and search totals come from ungrouped results, independent of daily and top rows', async () => {
  const row = (value: string, ...metrics: number[]) => ({
    dimensionValues: value ? [{ value }] : [],
    metricValues: metrics.map(n => ({ value: String(n) })),
  })
  const calls = intercept((url, init) => {
    if (url === batch) return Response.json({ reports: [
      { rows: [row('', 5, 14, 9)] },
      { rows: [row('20261031', 3, 6, 4), row('20261101', 4, 8, 5)] },
      { rows: [row('google / organic', 4, 9, 6)] },
      { rows: [row('mobile', 3, 7, 4)] },
      { rows: [row('Pakistan', 2, 5, 2)] },
    ] })
    const dimension = JSON.parse(String(init.body)).dimensions[0]
    if (!dimension) return Response.json({ rows: [summary] })
    const keys = [dimension === 'date' ? '2026-10-31' : 'call center']
    return Response.json({ rows: [{ keys, clicks: 1, impressions: 2, ctr: 0.5, position: 2 }] })
  })
  const reports = await googleReports(token, '123', site, 28)
  expect(calls).toHaveLength(4)
  expect(calls.every(({ init }) => init.method === 'POST')).toBe(true)
  const requests = JSON.parse(String(calls.find(call => call.url === batch)?.init.body)).requests
  expect(requests).toHaveLength(5)
  expect(requests[0].dateRanges).toEqual([{ startDate: '28daysAgo', endDate: 'yesterday' }])
  expect(requests[0].metrics).toEqual([{ name: 'totalUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }])
  expect(requests[0].dimensionFilter.filter.fieldName).toBe('platform')
  for (const call of calls.filter(call => call.url !== batch)) {
    expect(call.url).toBe(searchRoot + '/sc-domain%3Aexample.com/searchAnalytics/query')
    const range = JSON.parse(String(call.init.body))
    expect(Date.parse(range.endDate) - Date.parse(range.startDate)).toBe(27 * 86400000)
  }
  expect(reports.analytics).toMatchObject({
    visitors: 5, views: 14, sessions: 9,
    daily: [{ date: '2026-10-31', visitors: 3 }, { date: '2026-11-01', visitors: 4 }],
    sources: [{ name: 'google / organic', views: 9 }],
    devices: [{ name: 'mobile', sessions: 4 }],
    countries: [{ name: 'Pakistan', visitors: 2 }],
  })
  expect(reports.search).toMatchObject({
    ...summary,
    daily: [{ date: '2026-10-31', clicks: 1 }],
    keywords: [{ query: 'call center', ctr: 0.5 }],
  })
})

test('reports distinguish missing connections, no traffic and partial failures without exposing errors', async () => {
  const calls = intercept(url => Response.json(url === batch ? { reports: [{}, {}, {}, {}, {}] } : {}))
  expect(await googleReports(token, '', '', 7)).toEqual({ days: 7, analytics: null, search: null })
  expect(calls).toHaveLength(0)
  expect(await googleReports(token, '123', site, 7)).toMatchObject({
    analytics: { visitors: 0, daily: [], devices: [] },
    search: { clicks: 0, keywords: [] },
  })
  intercept(url => url === batch ? new Response(token, { status: 403 }) : Response.json({}))
  const failed = await googleReports(token, '123', site, 90)
  expect(failed.analytics).toBeNull()
  expect(failed.analyticsError).toContain('permissions')
  expect(failed.search?.impressions).toBe(0)
  expect(JSON.stringify(failed)).not.toContain(token)
  intercept(url => Response.json(url === batch ? { reports: [{}, {}, {}, {}, {}] } : { rows: [token] }))
  const malformed = await googleReports(token, '123', site, 90)
  expect(malformed.searchError).toBeTruthy()
  expect(malformed.search).toBeNull()
  expect(malformed.analytics?.sessions).toBe(0)
  expect(JSON.stringify(malformed)).not.toContain(token)
})

test('sitemap PUT encodes both paths, handles an empty response and rejects unrelated sites', async () => {
  const calls = intercept(() => new Response(null, { status: 204 }))
  await submitSitemap(token, prefix, sitemap)
  await submitSitemap(token, site, sitemap)
  await expect(submitSitemap(token, site, 'https://notexample.com/sitemap.xml')).rejects.toThrow(/property/)
  await expect(submitSitemap(token, prefix + 'blog/', sitemap)).rejects.toThrow(/property/)
  expect(calls).toHaveLength(2)
  expect(calls[0].url).toBe(searchRoot + '/' + encodeURIComponent(prefix) + '/sitemaps/' + encodeURIComponent(sitemap))
  expect(calls[0].init.method).toBe('PUT')
  expect(calls[0].init.body).toBeUndefined()
  intercept(() => { throw new Error(token) })
  await expect(submitSitemap(token, site, sitemap)).rejects.toThrow('Google could not complete this request.')
})
