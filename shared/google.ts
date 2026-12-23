export type ReportDays = 7 | 28 | 90

type ServiceErrors = {
  analyticsError?: string
  searchError?: string
}

export type GoogleProperties = ServiceErrors & {
  analytics: { id: string; name: string }[]
  sites: string[]
  ownedSites: string[]
}

export type AnalyticsMetrics = { visitors: number; views: number; sessions: number }
export type Breakdown = AnalyticsMetrics & { name: string }
export type AnalyticsReport = AnalyticsMetrics & {
  daily: (AnalyticsMetrics & { date: string })[]
  sources: Breakdown[]
  devices: Breakdown[]
  countries: Breakdown[]
}

// CTR is a fraction. Position is the impression-weighted average supplied by Google.
export type SearchMetrics = { clicks: number; impressions: number; ctr: number; position: number }
export type SearchReport = SearchMetrics & {
  daily: (SearchMetrics & { date: string })[]
  keywords: (SearchMetrics & { query: string })[]
}

// An unselected service is null without an error. A successful empty report has zero totals.
export type GoogleReports = ServiceErrors & {
  days: ReportDays
  analytics: AnalyticsReport | null
  search: SearchReport | null
}
