'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Inbox, Mail, Phone, RefreshCw, Search, X } from 'lucide-react'
import s from './Leads.module.css'

type Lead = {
  id: string
  received: number
  name: string
  company: string | null
  inquiry: string
  email: string
  phone: string
  message: string
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
}
type Results = {
  items: Lead[]
  counts: Record<string, number>
  total: number
  page: number
  pages: number
}

const initial = { search: '', type: '', page: 1 }
const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'long' })

export default function Leads() {
  const [filter, setFilter] = useState(initial)
  const [results, setResults] = useState<Results>()
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [active, setActive] = useState<Lead>()
  const top = useRef<HTMLDivElement>(null)

  function load(changes: Partial<typeof initial>) {
    setBusy(true)
    setError('')
    setFilter(current => ({ ...current, ...changes }))
  }

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ type: filter.type, page: String(filter.page) })
        const response = await fetch('/api/admin/leads?' + params, {
          cache: 'no-store', signal,
          headers: { 'X-Lead-Search': encodeURIComponent(filter.search.trim().toWellFormed()) },
        })
        if (response.status === 401) window.dispatchEvent(new Event('callco-session-expired'))
        if (!response.ok) throw new Error()
        const data: Results = await response.json()
        if (!signal.aborted) setResults(data)
      } catch {
        if (signal.aborted) return
        setResults(undefined)
        setError('Couldn’t load the inbox. Refresh to try again.')
      } finally {
        if (!signal.aborted) setBusy(false)
      }
    }, filter.search ? 250 : 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filter])

  function goTo(page: number) {
    load({ page })
    top.current?.focus({ preventScroll: true })
    top.current?.scrollIntoView({ block: 'start' })
  }

  const filtered = !!(filter.search || filter.type)
  const counts = results?.counts ?? {}
  const all = Object.values(counts).reduce((sum, count) => sum + count, 0)

  return (
    <div className={s.inbox} ref={top} tabIndex={-1}>
      <div className={s.head}>
        <div>
          <p className="a-kicker">Contact form · Last 90 days</p>
          <h1 className="a-heading">Form leads</h1>
        </div>
        <button className="a-btn" disabled={busy} onClick={() => load({ page: 1 })}>
          <RefreshCw size={16} className={busy ? 'a-spin' : ''} />Refresh
        </button>
      </div>
      <div className={s.toolbar}>
        <div className={s.search}>
          <Search size={17} aria-hidden />
          <input type="search" aria-label="Search leads" placeholder="Search contacts, messages or sources"
            maxLength={120} autoComplete="off" spellCheck={false} value={filter.search}
            onChange={event => load({ search: event.target.value, page: 1 })} />
        </div>
        {results && <div className={s.filters} role="group" aria-label="Filter by inquiry type">
          {Object.entries({ '': all, ...counts }).map(([type, count]) =>
            <button key={type} aria-pressed={filter.type === type} onClick={() => load({ type, page: 1 })}>
              {type || 'All'} <span>{count}</span>
            </button>
          )}
        </div>}
      </div>
      <div className={`a-card ${s.panel}`} aria-busy={busy}>
        {error && <p role="alert" className={`a-error ${s.empty}`}>{error}</p>}
        {busy && !results && <p className={s.empty} role="status">Loading leads…</p>}
        {results && !results.items.length && <div className={s.empty}>
          <Inbox size={32} strokeWidth={1.5} />
          <p role="status">{filtered ? 'No leads match these filters.' : 'No business inquiries in the last 90 days.'}</p>
          {filtered && <button className="a-btn" onClick={() => load(initial)}>Clear filters</button>}
        </div>}
        {!!results?.items.length && <>
          <div className={`${s.row} ${s.labels}`} aria-hidden="true">
            <span>Contact</span><span>Inquiry</span><span>Source</span><span>Received</span>
          </div>
          <ul>
            {results.items.map(lead => (
              <li key={lead.id}>
                <button className={s.row} aria-haspopup="dialog" disabled={busy}
                  aria-label={[lead.name, lead.company, lead.inquiry, timestamp.format(lead.received)].filter(Boolean).join(', ')}
                  onClick={() => setActive(lead)}>
                  <span className={s.contact}><strong>{lead.name}</strong><small>{lead.company || lead.email}</small></span>
                  <span className={s.subject}>{lead.inquiry}<small>{lead.message}</small></span>
                  <span className={s.source}>{lead.utm_source || 'Untracked'}</span>
                  <time dateTime={new Date(lead.received).toISOString()}>
                    {date.format(lead.received)}<small>{time.format(lead.received)}</small>
                  </time>
                  <ChevronRight size={17} />
                </button>
              </li>
            ))}
          </ul>
          <div className={s.footer}>
            <span role="status">{results.total} {results.total === 1 ? 'lead' : 'leads'} · Newest first</span>
            {results.pages > 1 && <nav aria-label="Lead pages">
              <button className="a-icon" aria-label="Previous page" disabled={busy || results.page === 1}
                onClick={() => goTo(results.page - 1)}><ChevronLeft size={16} /></button>
              <span role="status">Page {results.page} of {results.pages}</span>
              <button className="a-icon" aria-label="Next page" disabled={busy || results.page === results.pages}
                onClick={() => goTo(results.page + 1)}><ChevronRight size={16} /></button>
            </nav>}
          </div>
        </>}
      </div>
      {active && <Details lead={active} onClose={() => setActive(undefined)} />}
    </div>
  )
}

function Details({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => { modal.current?.showModal() }, [])
  const email = 'mailto:' + encodeURIComponent(lead.email).replace('%40', '@')
  const phone = 'tel:' + lead.phone.replace(/[^+0-9]/g, '')
  return (
    <dialog className={s.details} ref={modal} onClose={onClose} aria-labelledby="lead-name">
      <div className={s.head}>
        <span className="a-kicker">{lead.inquiry}</span>
        <button className="a-icon" aria-label="Close lead" onClick={() => modal.current?.close()}><X size={17} /></button>
      </div>
      <h2 id="lead-name">{lead.name}</h2>
      {lead.company && <p>{lead.company}</p>}
      <time dateTime={new Date(lead.received).toISOString()}>{timestamp.format(lead.received)}</time>
      <div className={s.actions}>
        <a className="a-btn primary" href={email}><Mail size={16} />Reply by email</a>
        <a className="a-btn" href={phone}><Phone size={16} />Call</a>
      </div>
      <dl>
        <dt>Email</dt><dd>{lead.email}</dd>
        <dt>Phone</dt><dd>{lead.phone}</dd>
        {lead.utm_source && <><dt>Source</dt><dd>{lead.utm_source}</dd></>}
        {lead.utm_medium && <><dt>Medium</dt><dd>{lead.utm_medium}</dd></>}
        {lead.utm_campaign && <><dt>Campaign</dt><dd>{lead.utm_campaign}</dd></>}
      </dl>
      <h3>Message</h3>
      <p className={s.message}>{lead.message}</p>
    </dialog>
  )
}
