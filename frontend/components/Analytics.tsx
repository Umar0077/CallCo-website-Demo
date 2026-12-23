'use client'

import Link from 'next/link'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { nav } from '@/shared/public-site'
import styles from './Analytics.module.css'

type Choice = 'granted' | 'denied'
type Submission = 'generate_lead' | 'job_application_submit'
type Method = 'phone' | 'whatsapp' | 'email'
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    [key: `ga-disable-${string}`]: boolean | undefined
  }
}

const preference = 'callco-analytics'
const openSettings = 'callco-analytics-settings'
const pages = new Map(nav.map(({ href, label }) => [href, label]))
pages.set('/privacy', 'Privacy Policy')
pages.set('/terms', 'Terms and Conditions')
pages.set('/blog/article', 'Blog article')

// Keep free-form slugs, form prefills, query strings and fragments out of GA.
function pageRoute(path: string) {
  return /^\/blog\/[^/]+$/.test(path) ? '/blog/article' : path
}

function publicPage(path: string) {
  const route = pageRoute(path)
  const title = pages.get(route)
  if (title) return { page_title: title, page_location: location.origin + route }
}

function referralOrigin() {
  if (!document.referrer) return ''
  const url = new URL(document.referrer)
  return /^https?:$/.test(url.protocol) && url.origin !== location.origin ? url.origin : ''
}

const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}
let configured = ''
let active = ''
let referrer = ''
const managedStreams = new Set<string>()

function managed(id: string) {
  return id.startsWith('GTM-')
}

// A container chooses its own stream ID. Remember any GA cookies it created
// so the same opt-out flag applies after a soft navigation or a withdrawal.
function streams(id: string) {
  if (!managed(id)) return [id]
  try {
    for (const [, suffix] of document.cookie.matchAll(/(?:^|;\s*)_ga_([A-Z0-9]+)=/g)) {
      managedStreams.add('G-' + suffix)
    }
  } catch {}
  return managedStreams
}

function enable(id: string) {
  for (const stream of streams(id)) window[`ga-disable-${stream}`] = false
  active = id
  window.dataLayer ??= []
  if (managed(id)) {
    // Permit the Google tag and GA4 events with data layer, constant and event
    // variables. No custom HTML, third-party pixels or automatic form listeners.
    window.dataLayer.push({
      'gtm.allowlist': ['gaawc', 'googtag', 'gaawe', 'v', 'c', 'e'],
      ...publicPage(location.pathname),
      page_referrer: referralOrigin(),
    })
  }
  // gtag.js consumes the arguments object, not an array of argument values.
  window.gtag ??= function () { window.dataLayer!.push(arguments) }
  const tag = window.gtag
  if (configured !== id) tag('consent', 'default', denied)
  tag('consent', 'update', { ...denied, analytics_storage: 'granted' })
  if (configured === id) return
  configured = id
  // Also disable Enhanced Measurement in the stream to suppress automatic
  // history, form and outbound link events outside our explicit event list.
  tag('set', {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: 'none',
    cookie_expires: 90 * 86400,
    ...publicPage(location.pathname),
    page_referrer: referralOrigin(),
  })
  if (managed(id)) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  } else {
    tag('js', new Date())
    tag('config', id, { send_page_view: false })
  }
}

function disable(id: string) {
  if (active !== id) return
  active = ''
  for (const stream of streams(id)) window[`ga-disable-${stream}`] = true
  if (managed(id)) window.dataLayer?.push({ 'gtm.allowlist': [] })
  window.gtag?.('consent', 'update', denied)
}

function withdraw(id: string) {
  disable(id)
  try {
    document.cookie = '_ga=; Max-Age=0; Path=/'
    for (const stream of streams(id)) document.cookie = `_ga_${stream.slice(2)}=; Max-Age=0; Path=/`
  } catch {}
}

function track(event: Submission | 'contact_click' | 'page_view', method?: Method) {
  if (!active) return
  const page = publicPage(location.pathname)
  if (!page) return
  const fields = { ...page, page_referrer: referrer }
  if (event === 'page_view') window.gtag?.('set', fields)
  if (managed(active)) {
    // Reset method between events so a prior contact click cannot label a form receipt.
    window.dataLayer?.push({ event, ...fields, method })
  } else {
    window.gtag?.('event', event, { send_to: active, ...fields, ...(method && { method }) })
  }
}

export function trackSubmission(event: Submission) {
  // A blocked analytics script must never turn a confirmed receipt into an error.
  try { track(event) } catch {}
}

function contactClick({ target }: MouseEvent) {
  const link = target instanceof Element && target.closest('a')
  if (!link) return
  if (link.protocol === 'tel:') track('contact_click', 'phone')
  else if (link.protocol === 'mailto:') track('contact_click', 'email')
  else if (link.origin === 'https://wa.me') track('contact_click', 'whatsapp')
}

export function AnalyticsSettings() {
  return (
    <button
      type="button"
      id="analytics-settings"
      className={styles.settings}
      onClick={() => document.dispatchEvent(new Event(openSettings))}
    >
      Analytics settings
    </button>
  )
}

type Props = { measurementId: string; containerId?: string }

export default function Analytics({ measurementId, containerId = '' }: Props) {
  const id = containerId || measurementId
  const path = usePathname()
  const [choice, setChoice] = useState<Choice | null>(null)
  const [visible, setVisible] = useState(false)
  const managing = useRef(false)
  const panel = useRef<HTMLElement>(null)
  const previous = useRef('')
  const enabled = Boolean(id && choice === 'granted' && pages.has(pageRoute(path)))

  useEffect(() => {
    if (!id) return
    function sync() {
      let saved
      try { saved = localStorage.getItem(preference) } catch {}
      if (saved !== 'granted' && active) withdraw(id)
      const value = saved === 'granted' || saved === 'denied' ? saved : null
      setChoice(value)
      setVisible(value === null)
    }
    function changed(event: StorageEvent) {
      if (event.key === preference || event.key === null) sync()
    }
    function open() {
      managing.current = true
      setVisible(true)
      panel.current?.focus()
    }
    sync()
    window.addEventListener('storage', changed)
    window.addEventListener('pageshow', sync)
    document.addEventListener(openSettings, open)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener('pageshow', sync)
      document.removeEventListener(openSettings, open)
    }
  }, [id])

  useLayoutEffect(() => {
    if (!enabled) {
      previous.current = ''
      return
    }
    enable(id)
    document.addEventListener('click', contactClick)
    return () => {
      // Next.js can unmount the public shell while gtag.js stays in memory.
      disable(id)
      document.removeEventListener('click', contactClick)
    }
  }, [enabled, id])

  useEffect(() => {
    if (!enabled || path === previous.current || path !== location.pathname) return
    referrer = publicPage(previous.current)?.page_location ?? referralOrigin()
    previous.current = path
    track('page_view')
  }, [enabled, id, path])

  useEffect(() => {
    if (visible && managing.current) panel.current?.focus()
  }, [visible])

  function close() {
    setVisible(false)
    if (managing.current) document.getElementById('analytics-settings')?.focus({ preventScroll: true })
    managing.current = false
  }
  function choose(value: Choice) {
    if (value === 'denied') withdraw(id)
    try { localStorage.setItem(preference, value) } catch {}
    setChoice(value)
    close()
  }

  if (!id) return null
  return (
    <>
      {enabled && (
        <Script
          src={`https://www.googletagmanager.com/${managed(id) ? 'gtm.js' : 'gtag/js'}?id=${id}`}
          referrerPolicy="no-referrer"
        />
      )}
      {visible && (
        <aside
          className={styles.panel}
          ref={panel}
          tabIndex={-1}
          aria-labelledby="analytics-heading"
          onKeyDown={(e) => { if (e.key === 'Escape') close() }}
        >
          <h2 id="analytics-heading">
            Analytics cookies
            {choice && <span>{choice === 'granted' ? 'On' : 'Off'}</span>}
          </h2>
          <p>
            With your permission, we use Google Analytics to count visits, clicks on contact links
            and completed forms. <Link href="/privacy#analytics" onClick={close}>Privacy Policy</Link>
          </p>
          <div>
            <button type="button" onClick={() => choose('denied')}>Decline</button>
            <button type="button" onClick={() => choose('granted')}>Allow analytics</button>
          </div>
        </aside>
      )}
    </>
  )
}
