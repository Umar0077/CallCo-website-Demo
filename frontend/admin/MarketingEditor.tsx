'use client'

import { useState, type FormEvent } from 'react'
import {
  Check, Copy, Link2, ArrowRightLeft,
  Plus, Save, Trash2, Undo2,
} from 'lucide-react'
import type { Site } from '@/shared/content'
import { PageSeo } from './PageSeo'
import GoogleTools from './GoogleTools'
import type { Article } from '@/shared/blog'
import { pageDefaults } from '@/shared/page-meta'
import { destination, marketingSchema, type CampaignLink, type Marketing, type PagePath } from '@/shared/marketing'
import s from './marketing.module.css'

type Props = {
  section: 'google' | 'seo' | 'links' | 'redirects'
  oauthError: boolean
  articles: Article[]
  base: string
  site: Site
  initial: Marketing
  busy: boolean
  onDirty: (value: boolean) => void
  onSave: (value: Marketing) => Promise<void>
}

const headings = {
  google: ['Google tools', 'Connect the website to your Google properties and submit the sitemap.'],
  seo: ['Page SEO', 'Manage search results, social previews and indexing for pages and articles.'],
  redirects: ['Redirects', 'Send old links to a published page. Current pages always take priority.'],
  links: ['Campaign links', 'Create short links for outreach. New business inquiries can show the campaign that brought them here.'],
}

function CopyLink({ url }: { url: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Copied')
    } catch { setStatus('Select the address to copy it') }
    setTimeout(() => setStatus(''), 2400)
  }
  return <div className={s.copy}>
    <a href={url} target="_blank" rel="noreferrer">{url}</a>
    <button type="button" className="a-btn" onClick={copy} aria-live="polite">
      {status === 'Copied' ? <Check size={15}/> : <Copy size={15}/>}{status || 'Copy'}
    </button>
  </div>
}

export default function MarketingEditor({ section, articles, oauthError, base, site, initial, busy, onDirty, onSave }: Props) {
  const [fields, setFields] = useState(initial)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const pages = pageDefaults(site)
  const targets = [...pages, ...articles.filter(item => item.published).map(item => ({ path: '/blog/' + item.slug, label: item.title }))]
  const dirty = JSON.stringify(fields) !== JSON.stringify(initial)

  function update(changes: Partial<Marketing>) {
    const next = { ...fields, ...changes }
    setFields(next)
    onDirty(JSON.stringify(next) !== JSON.stringify(initial))
    setMessage('')
    setError('')
  }
  function editRedirect(i: number, change: Partial<Marketing['redirects'][number]>) {
    update({ redirects: fields.redirects.map((item, j) => i === j ? { ...item, ...change } : item) })
  }
  function editLink(i: number, change: Partial<CampaignLink>) {
    update({ links: fields.links.map((item, j) => i === j ? { ...item, ...change } : item) })
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!dirty || busy) return
    const result = marketingSchema.safeParse(fields)
    if (!result.success) {
      const issue = result.error.issues[0]
      const link = issue.path[0] === 'links' && typeof issue.path[1] === 'number'
      return setError((link ? 'Link ' + (Number(issue.path[1]) + 1) + ' · ' : '') + issue.message)
    }
    try {
      await onSave(result.data)
      setFields(result.data)
      setMessage('Changes saved')
      setError('')
    } catch (e) { setError((e as Error).message) }
  }
  return <form className={s.editor} onSubmit={submit}>
    <header>
      <span className="a-kicker">Marketing</span>
      <h1 className="a-heading">{headings[section][0]}</h1>
      <p>{headings[section][1]}</p>
    </header>
    <fieldset disabled={busy}>
      {section === 'google' && <GoogleTools settings={fields} initial={initial} base={base} dirty={dirty}
        error={oauthError} update={update} sitemap={<CopyLink url={base + '/sitemap.xml'}/>}/>}
      {section === 'seo' && <PageSeo site={site} settings={fields} onChange={update} origin={base} articles={articles}/>}
      {section === 'redirects' && <div className={s.links}>
        {!fields.redirects.length && <section className={'a-card ' + s.box}>
          <div className={s.name}><i><ArrowRightLeft/></i><h2>No redirects yet</h2></div>
          <p>Use a temporary redirect to test an old address. A permanent redirect can be cached by browsers and search engines. Only internal destinations are allowed.</p>
        </section>}
        {fields.redirects.map((rule, i) => <section key={i} className={'a-card ' + s.box}>
          <div className={s.name}><i><ArrowRightLeft/></i><h2>Redirect {i+1}</h2>
            <button type="button" className="a-icon" aria-label={'Remove redirect ' + (i+1)}
              onClick={() => update({ redirects: fields.redirects.filter((_, j) => i !== j) })}><Trash2 size={16}/></button>
          </div>
          <div className={s.row}>
            <div><label htmlFor={'from'+i}>Old path</label><input required id={'from'+i} placeholder="/old-services"
              maxLength={200} value={rule.from} onChange={e => editRedirect(i, { from: e.target.value })}/></div>
            <div><label htmlFor={'to'+i}>Destination</label>
              <select id={'to'+i} value={rule.to} onChange={e => editRedirect(i, { to: e.target.value as typeof rule.to })}>
                {!targets.some(page => page.path === rule.to) && <option disabled value={rule.to}>Choose a published page</option>}
                {targets.map(item => <option key={item.path} value={item.path}>{item.label}</option>)}
              </select></div>
            <div><label htmlFor={'kind'+i}>Redirect type</label>
              <select id={'kind'+i} value={rule.permanent ? '308' : '307'} onChange={e => editRedirect(i, { permanent: e.target.value === '308' })}>
                <option value="307">307 · Temporary</option><option value="308">308 · Permanent</option>
              </select></div>
          </div>
          {rule.permanent && <p>Browsers may remember this redirect even after you remove it.</p>}
          {initial.redirects.some(item => JSON.stringify(item) === JSON.stringify(rule)) && <CopyLink url={base + rule.from}/>}
        </section>)}
        <button className="a-btn" type="button" disabled={fields.redirects.length >= 200}
          onClick={() => update({ redirects: [...fields.redirects, { from: '', to: '/', permanent: false }] })}>
          <Plus size={16}/>Add redirect</button>
      </div>}
      {section === 'links' && <div className={s.links}>
        {fields.links.length === 0 && <section className={'a-card ' + s.box}>
          <div className={s.name}><i><Link2/></i><h2>Start with a campaign</h2></div>
          <p>Give each channel a short address, choose a page and add public campaign labels. For example, a LinkedIn post can point to the Services page. Leave personal details out of links.</p>
        </section>}
        {fields.links.map((link,i) => {
          const saved = initial.links.some(item => JSON.stringify(item) === JSON.stringify(link))
          return <section key={i} className={'a-card ' + s.box}>
            <div className={s.name}><i><Link2/></i><h2>Link {i + 1}</h2>
              <button className="a-icon" type="button" aria-label={'Remove link ' + (i + 1)}
                onClick={() => update({ links: fields.links.filter((_, j) => i !== j) })}><Trash2 size={16}/></button></div>
            <div className={s.row}>
              <div><label htmlFor={'slug'+i}>Short address</label>
                <div className={s.slug}><span>/go/</span><input id={'slug'+i} required maxLength={64} placeholder="linkedin-support" value={link.slug}
                  onChange={e => editLink(i, { slug: e.target.value.toLowerCase() })}/></div></div>
              <div><label htmlFor={'path'+i}>Landing page</label>
                <select id={'path'+i} value={link.path} onChange={e => editLink(i, { path: e.target.value as PagePath })}>
                  {pages.map(item => <option key={item.path} value={item.path}>{item.label}</option>)}
                </select></div>
            </div>
            <div className={s.row}>
              {([['utm_source','Source','linkedin'],['utm_medium','Medium','social'],['utm_campaign','Campaign','customer-support']] as const).map(([key,label,hint]) =>
                <div key={key}><label htmlFor={key+i}>{label}</label>
                  <input id={key+i} required maxLength={64} value={link[key]} placeholder={hint} onChange={e => editLink(i, { [key]: e.target.value })}/></div>)}
            </div>
            {saved ? <CopyLink url={base + '/go/' + link.slug}/> : <p>Save changes to activate this address.</p>}
            <p>{destination(link, base).href}</p>
          </section>
        })}
        <button className="a-btn" type="button" disabled={fields.links.length >= 100}
          onClick={() => update({ links: [...fields.links, { slug: '', path: '/services', utm_source: '', utm_medium: '', utm_campaign: '' }] })}>
          <Plus size={16}/>Add campaign link</button>
      </div>}
    </fieldset>
    <div className={s.save}>
      {error ? <p role="alert" className="a-error">{error}</p> :
        <span role="status">{dirty ? 'Unsaved changes' : <><Check size={15}/>{message || 'Up to date'}</>}</span>}
      <button className="a-btn" type="button" disabled={busy || !dirty} onClick={() => update(initial)}><Undo2 size={15}/>Revert</button>
      <button className="a-btn primary" disabled={busy || !dirty}><Save size={15}/>{busy ? 'Saving…' : 'Save changes'}</button>
    </div>
  </form>
}
