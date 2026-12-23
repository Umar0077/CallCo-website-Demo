'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChartNoAxesCombined, Globe, Link2, RefreshCw, Search, Send } from 'lucide-react'
import type { Marketing } from '@/shared/marketing'
import type { GoogleStatus } from '@/shared/google-status'
import { request } from './api'
import s from './marketing.module.css'

type Props = {
  base: string
  settings: Marketing
  initial: Marketing
  update: (patch: Partial<Marketing>) => void
  dirty: boolean
  error: boolean
  sitemap: ReactNode
}

// Only persist the content token, never raw markup.
function token(value: string) {
  if (!value.trim().startsWith('<')) return value.trim()
  const name = value.match(/\bname\s*=\s*["']google-site-verification["']/i)
  const content = value.match(/\bcontent\s*=\s*["']([A-Za-z0-9_-]+)["']/i)
  return name && content ? content[1] : value
}

export default function GoogleTools({ base, settings, update, dirty, sitemap, error, initial }: Props) {
  const [status, setStatus] = useState<GoogleStatus>()
  const [working, setWorking] = useState(true)
  const [notice, setNotice] = useState('')
  const [failure, setFailure] = useState(error ? 'Google sign-in was cancelled or could not be completed.' : '')
  useEffect(() => {
    let active = true
    request<GoogleStatus>('google-status').then(result => {
      if (active) setStatus(result)
    }).catch(e => {
      if (active) setFailure(e.message)
    }).finally(() => { if (active) setWorking(false) })
    return () => { active = false }
  }, [])

  async function run(action: 'status' | 'disconnect' | 'sitemap') {
    if (action === 'disconnect' && !window.confirm('Revoke Google access for this project? This can disconnect other clients using the same grant. The website tracking switch and verification tag will stay as saved.')) return
    setWorking(true)
    setNotice('')
    setFailure('')
    try {
      if (action === 'sitemap') {
        await request('google-sitemap')
        setNotice('Google accepted the sitemap submission. Processing and indexing may take time.')
      } else {
        setStatus(await request<GoogleStatus>('google-' + action))
      }
    } catch (e) {
      setFailure((e as Error).message)
    } finally { setWorking(false) }
  }

  const props = status?.properties
  const ga = props?.analytics.some(item => item.id === initial.propertyId)
  const access = props?.sites.includes(initial.searchSite)
  const verified = props?.ownedSites.includes(initial.searchSite)
  return <div className={s.google}>
    <section className={'a-card ' + s.box + ' ' + s.wide}>
      <div className={s.name}><i><Link2/></i><h2>Google account</h2>
        <small data-active={!!status?.connected}>{working && !status ? 'Checking…' : status?.connected ? 'Connected' : 'Not Connected'}</small></div>
      <p>{status?.connected
        ? 'Choose the properties to report on below. Refresh after making changes in Google.'
        : 'Authorize access to read Analytics reports and manage Search Console sitemaps. Saved tracking IDs stay inactive until you connect.'}</p>
      {status && !status.configured && <details className={s.guide} open>
        <summary>Google OAuth setup required</summary>
        <p>In a dedicated Google Cloud project, enable the Analytics Data, Analytics Admin and Search Console APIs. Create a web client with this exact redirect URI.</p>
        <code>{base}/api/admin/google/callback</code>
        <p>Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and a private GOOGLE_TOKEN_KEY on the server. Use a random 32-byte key encoded as base64. Restart the website, then refresh the connection here.</p>
      </details>}
      <div className={s.actions}>
        <button type="button" className="a-btn primary" disabled={!status?.configured || working || dirty}
          onClick={() => location.assign('/api/admin/google/connect')}>{status?.connected ? 'Reconnect Google' : 'Connect Google'}<ArrowUpRight size={16}/></button>
        <button type="button" className="a-btn" disabled={working} onClick={() => run('status')}><RefreshCw size={15}/>Refresh status</button>
        {(status?.connected || status?.error) && <button type="button" className="a-btn" disabled={working || dirty} onClick={() => run('disconnect')}>Disconnect</button>}
      </div>
      {dirty && <p>Save or revert edits before connecting, disconnecting or submitting a sitemap.</p>}
      {(failure || status?.error) && <p role="alert" className="a-error">{failure || status?.error}</p>}
    </section>
    <section className={'a-card ' + s.box}>
      <div className={s.name}><i><ChartNoAxesCombined/></i><h2>Google Analytics 4</h2>
        <small data-active={!!ga}>{ga ? 'Connected' : 'Not Connected'}</small></div>
      <div><label htmlFor="ga-property">Reporting property</label>
        <select id="ga-property" disabled={!props || !!props.analyticsError} value={settings.propertyId}
          onChange={e => update({ propertyId: e.target.value })}>
          <option value="">Select a GA4 property</option>
          {settings.propertyId && !props?.analytics.some(item => item.id === settings.propertyId) && <option value={settings.propertyId} disabled>{settings.propertyId} · Unavailable</option>}
          {props?.analytics.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
        </select></div>
      {props && !props.analytics.length && <p>{props.analyticsError || 'No accessible Analytics properties were found.'}</p>}
      <div><label htmlFor="ga">Measurement ID</label>
        <input id="ga" value={settings.measurementId} placeholder="G-XXXXXXXXXX" autoComplete="off" maxLength={22}
          onChange={e => update({ measurementId: e.target.value.trim().toUpperCase() })}/></div>
      <p>Use the matching web stream ID from Admin → Data streams. Turn off Enhanced Measurement, Google signals and user-provided data collection in Google.</p>
      <a className={s.external} href="https://analytics.google.com/" target="_blank" rel="noreferrer">Open Analytics <ArrowUpRight size={16}/></a>
    </section>
    <section className={'a-card ' + s.box}>
      <div className={s.name}><i><Search/></i><h2>Search Console</h2>
        <small data-active={!!access}>{verified ? 'Verified owner' : access ? 'Property access' : 'Not Connected'}</small></div>
      <div><label htmlFor="site-property">Search property</label>
        <select id="site-property" disabled={!props || !!props.searchError} value={settings.searchSite}
          onChange={e => update({ searchSite: e.target.value })}>
          <option value="">Select a Search Console property</option>
          {settings.searchSite && !props?.sites.includes(settings.searchSite) && <option value={settings.searchSite} disabled>{settings.searchSite} · Unavailable</option>}
          {props?.sites.map(site => <option key={site} value={site}>{site}</option>)}
        </select></div>
      {props && !props.sites.length && <p>{props.searchError || 'No verified property for this website was found. Check access in Google, then refresh.'}</p>}
      <div><label htmlFor="gsc">HTML verification tag or content value</label>
        <input id="gsc" value={settings.verification} placeholder="google-site-verification content" autoComplete="off" maxLength={500}
          onChange={e => update({ verification: token(e.target.value) })}/></div>
      <p><strong>{initial.verification ? 'Tag installed' : 'No tag installed'}</strong> · Add <strong>{base}/</strong> as a URL-prefix property in Google. Paste its tag, save, then choose Verify in Search Console. Keep the tag installed. DNS-verified domains can leave this blank.</p>
      <a className={s.external} href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Open Search Console <ArrowUpRight size={16}/></a>
    </section>
    <section className={'a-card ' + s.box + ' ' + s.wide}>
      <div className={s.name}><i><ChartNoAxesCombined/></i><h2>Tracking &amp; Google Tag Manager</h2>
        <small data-active={!!status?.connected && initial.tracking}>{!status?.connected ? 'Not Connected' : initial.tracking ? 'Tracking enabled' : 'Tracking disabled'}</small></div>
      <div className={s.row}>
        <div><label htmlFor="method">Tracking method</label>
          <select id="method" value={settings.mode} onChange={e => update({ mode: e.target.value as Marketing['mode'] })}>
            <option value="ga4">Direct Google Analytics 4</option>
            <option value="gtm">Google Tag Manager</option>
          </select></div>
        <div><label htmlFor="gtm">Web container ID</label>
          <input id="gtm" value={settings.containerId} placeholder="GTM-XXXXXXX" autoComplete="off" maxLength={24}
            onChange={e => update({ containerId: e.target.value.trim().toUpperCase() })}/></div>
      </div>
      <label className={s.toggle}><input type="checkbox" checked={settings.tracking}
        onChange={e => update({ tracking: e.target.checked })}/>Enable tracking after visitor consent</label>
      <p>Only one tracking method loads. Tag Manager replaces the direct tag. Publish a dedicated web container with analytics-only tags and automatic page views turned off. Disconnecting pauses tracking for new page loads.</p>
      <a className={s.external} href="https://tagmanager.google.com/" target="_blank" rel="noreferrer">Open Tag Manager <ArrowUpRight size={16}/></a>
    </section>
    <section className={'a-card ' + s.box}>
      <div className={s.name}><i><Globe/></i><h2>XML sitemap</h2><small data-active="true">Automatic</small></div>
      <p>The sitemap updates when you publish articles or change indexing settings in Page SEO. Submit it here with a connected Search Console property or copy the address into Google.</p>
      {sitemap}
      <div className={s.actions}>
        <button type="button" className="a-btn" disabled={!access || working || dirty} onClick={() => run('sitemap')}><Send size={15}/>Submit sitemap</button>
        <a className="a-btn" href="/robots.txt" target="_blank" rel="noreferrer">View robots.txt <ArrowUpRight size={16}/></a>
      </div>
      {notice && <p role="status">{notice}</p>}
      {failure && <p className="a-error">{failure}</p>}
    </section>
  </div>
}
