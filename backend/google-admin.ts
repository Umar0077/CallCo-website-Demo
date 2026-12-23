import 'server-only'
import { z } from 'zod'
import { origin } from './seo'
import { marketingDocument } from './marketing'
import { googleConnection, googleAccessToken, disconnectGoogle, GoogleRevocationError } from './google-oauth'
import { googleProperties, googleReports, submitSitemap } from './google-reports'
import type { GoogleStatus, ReportResult } from '@/shared/google-status'

// Domain properties cover subdomains. URL-prefix properties must cover this whole site.
export function matchesWebsite(site: string) {
  if (site === origin.origin + '/') return true
  return site === 'sc-domain:' + origin.hostname ||
    (origin.hostname.startsWith('www.') && site === 'sc-domain:' + origin.hostname.slice(4))
}

async function status(): Promise<GoogleStatus> {
  const connection = await googleConnection()
  if (!connection.connected) return connection
  try {
    const properties = await googleProperties(await googleAccessToken())
    properties.sites = properties.sites.filter(matchesWebsite)
    properties.ownedSites = properties.ownedSites.filter(matchesWebsite)
    return { ...connection, properties }
  } catch {
    return { ...connection, connected: false, error: 'Google access could not be confirmed. Retry or reconnect your account.' }
  }
}

const period = z.strictObject({ days: z.union([z.literal(7), z.literal(28), z.literal(90)]) })

// Called only after same-origin and admin session checks in handleAdminRequest.
export async function googleAction(action: string, input: unknown) {
  if (action === 'google-status') return status()
  if (action === 'google-disconnect') {
    try { await disconnectGoogle() } catch (e) {
      if (!(e instanceof GoogleRevocationError)) throw e
      return { ...await googleConnection(), error: 'Disconnected locally. Remove this app in your Google Account to finish revoking access.' }
    }
    return googleConnection()
  }
  const { value: { propertyId, searchSite } } = await marketingDocument()
  if (searchSite && !matchesWebsite(searchSite)) return { error: 'Select a Search Console property for this website.' }
  const { connected } = await googleConnection()
  if (action === 'google-reports') {
    const span = period.safeParse(input)
    if (!span.success) return { error: 'Choose a reporting period.' }
    const result: ReportResult = { connected }
    if (!connected || (!propertyId && !searchSite)) return result
    try {
      result.reports = await googleReports(await googleAccessToken(), propertyId, searchSite, span.data.days)
    } catch {
      result.error = 'Google could not return this report. Try again or check your connection in Google tools.'
    }
    return result
  }
  if (action === 'google-sitemap') {
    if (!connected || !searchSite) return { error: 'Connect Google and save a Search Console property first.' }
    try {
      const token = await googleAccessToken()
      const { sites } = await googleProperties(token)
      if (!sites.includes(searchSite)) return { error: 'Check your Search Console access to this property.' }
      await submitSitemap(token, searchSite, new URL('/sitemap.xml', origin).href)
      return { submitted: true }
    } catch {
      return { error: 'Google did not confirm submission. Check Search Console permissions and retry.' }
    }
  }
  throw new Error('Unknown Google action')
}
