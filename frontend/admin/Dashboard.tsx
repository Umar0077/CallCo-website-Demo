'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, ChevronRight, CircleHelp, FilePenLine,
  Globe, Headset, House, Images, LayoutDashboard, ListOrdered, LogOut, Megaphone, Menu, Newspaper,
  Pencil, Phone, Plus, Share2, ShieldCheck, UsersRound, X, type LucideIcon,
  Inbox, ChartNoAxesCombined, Link2, Search, Waypoints, ArrowRightLeft,
} from 'lucide-react'
import { MotionConfig, motion } from 'motion/react'
import type { Article } from '@/shared/blog'
import type { Site } from '@/shared/content'
import { BrandMark } from '@/frontend/components/BrandMark'
import { Cover } from '../blog/Cover'
import { Password } from './Password'
import SiteEditor from './SiteEditor'
import BlogEditor from './BlogEditor'
import Leads from './Leads'
import MarketingEditor from './MarketingEditor'
import Reports from './Reports'
import ReportAccess from './ReportAccess'
import type { Marketing } from '@/shared/marketing'
import { request } from './api'
import { StudioBackdrop, Waves } from './Waves'
import './dashboard.css'

type Document<T> = { value: T; revision: number }
type Navigate = (page: string, slug?: string) => void

const groups: { label: string; links: [string, string, LucideIcon][] }[] = [
  { label: 'Workspace', links: [
    ['overview', 'Overview', LayoutDashboard], ['blog', 'Blog', Newspaper],
  ] },
  { label: 'Marketing', links: [
    ['reports', 'Analytics', ChartNoAxesCombined], ['leads', 'Form leads', Inbox],
    ['seo', 'Page SEO', Search], ['google', 'Google tools', Waypoints],
    ['redirects', 'Redirects', ArrowRightLeft], ['links', 'Campaign links', Link2],
  ] },
  { label: 'Website', links: [
    ['home', 'Homepage', House], ['services', 'Services', Headset],
    ['campaigns', 'Campaigns', Megaphone], ['process', 'How we work', ListOrdered], ['gallery', 'Images', Images],
  ] },
  { label: 'Careers', links: [
    ['jobs', 'Vacancies', BriefcaseBusiness], ['interests', 'Career interests', UsersRound], ['faq', 'Careers FAQ', CircleHelp],
  ] },
  { label: 'Business', links: [
    ['company', 'Company', Building2], ['phones', 'Phone numbers', Phone], ['socials', 'Social links', Share2],
    ['access', 'Report access', ShieldCheck],
  ] },
]

export default function Dashboard({ website, blog, marketing, base, google }: {
  website: Document<Site>; blog: Document<Article[]>; marketing: Document<Marketing>; base: string
  google?: 'connected' | 'error'
}) {
  const [content, setContent] = useState(website)
  const [settings, setSettings] = useState(marketing)
  const [library, setLibrary] = useState(blog)
  const [page, setPage] = useState(google ? 'google' : 'overview')
  const [panel, setPanel] = useState(0)
  const [slug, setSlug] = useState('')
  const [dirty, setDirty] = useState(false)
  const [expired, setExpired] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const drawer = useRef<HTMLDialogElement>(null)
  const main = useRef<HTMLElement>(null)
  const current = groups.flatMap(group => group.links).find(link => link[0] === page)
  const drafts = library.value.filter(post => !post.published).length
  useEffect(() => {
    const expire = () => setExpired(true)
    const checkHistory = (event: PageTransitionEvent) => { if (event.persisted) location.reload() }
    window.addEventListener('callco-session-expired', expire)
    window.addEventListener('pageshow', checkHistory)
    return () => {
      window.removeEventListener('callco-session-expired', expire)
      window.removeEventListener('pageshow', checkHistory)
    }
  }, [])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function navigate(next: string, article = '') {
    if (busy || (dirty && !window.confirm('Discard unsaved changes?'))) return
    drawer.current?.close()
    setDirty(false)
    setPanel(value => value + 1)
    setPage(next)
    setSlug(article)
    setError('')
    window.scrollTo({ top: 0, behavior: 'instant' })
    main.current?.focus({ preventScroll: true })
  }

  async function signOut() {
    if (busy || (dirty && !window.confirm('Discard unsaved changes and sign out?'))) return
    drawer.current?.close()
    setBusy(true)
    setDirty(false)
    try {
      await request('logout')
      location.replace('/admin/login')
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  async function persist(type: 'site' | 'blog' | 'marketing', fields: object) {
    setBusy(true)
    try {
      if (type === 'site') setContent(await request<Document<Site>>(type, { ...fields, revision: content.revision }))
      else if (type === 'marketing') setSettings(await request<Document<Marketing>>(type, { ...fields, revision: settings.revision }))
      else setLibrary(await request<Document<Article[]>>(type, { ...fields, revision: library.revision }))
      setDirty(false)
      setExpired(false)
    } finally {
      setBusy(false)
    }
  }

  function navigation(mobile: boolean) {
    return <div className="a-sidebar">
      <div className="a-side-head">
        <a href="/" target="_blank" rel="noreferrer"><BrandMark compact/></a>
        {mobile && <button className="a-icon" onClick={() => drawer.current?.close()} aria-label="Close menu"><X size={18}/></button>}
      </div>
      <nav aria-label="Administration">
        {groups.map(group => <div key={group.label}>
          <p>{group.label}</p>
          {group.links.map(([key,label,Icon]) =>
            <button key={key} aria-current={page === key ? 'page' : undefined}
              onClick={() => navigate(key)} disabled={busy}>
              {page === key && <motion.span className="a-indicator" layoutId={'selected' + mobile}
                transition={{ type: 'spring', stiffness: 410, damping: 37 }}/>}
              <Icon size={17} strokeWidth={1.75}/>{label}
              {key === 'blog' && drafts > 0 && <small>{drafts}</small>}
            </button>
          )}
        </div>)}
      </nav>
      <div className="a-side-foot">
        <button onClick={() => navigate('account')} className="a-profile" aria-label="Account settings">
          <span>A</span><span>Super Admin<small>Account settings</small></span>
        </button>
        <button className="a-icon" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={16}/></button>
      </div>
    </div>
  }

  return <MotionConfig reducedMotion="user">
    <div className="a-dashboard">
      <StudioBackdrop/>
      <aside>{navigation(false)}</aside>
      <dialog className="a-drawer" ref={drawer} aria-label="Menu" onClick={e => {
        if (e.target === drawer.current) drawer.current.close()
      }}>{navigation(true)}</dialog>
      <div className="a-body">
        <div className="a-top">
          <button aria-label="Open menu" className="a-icon" onClick={() => drawer.current?.showModal()}><Menu size={20}/></button>
          <span>Website studio</span><ChevronRight size={15}/><strong>{current?.[1] ?? 'Account'}</strong>
          <a className="a-btn" href="/" target="_blank" rel="noreferrer"><Globe size={15}/>View website<ArrowUpRight size={15}/></a>
        </div>
        <main tabIndex={-1} ref={main}>
          {expired && <p className="a-error" role="alert">Your session ended. <a href="/admin/login" target="_blank" rel="noreferrer">Sign in in another tab</a> and try again.</p>}
          {error && !expired && <p role="alert" className="a-error">{error}</p>}
          <div key={panel} className="a-panel">
            {page === 'overview' ? <Overview articles={library.value} site={content.value} navigate={navigate}/> :
              page === 'blog' ? <BlogEditor articles={library.value} initial={slug} onDirty={setDirty}
                onSave={(article, originalSlug) => persist('blog', { type: 'save', article, originalSlug })}
                onDelete={slug => persist('blog', { type: 'delete', slug })}/> :
              page === 'account' ? <Account/> :
              page === 'leads' ? <Leads/> :
              page === 'reports' ? <Reports configure={() => navigate('google')}/> :
              page === 'access' ? <ReportAccess/> :
              page === 'seo' || page === 'google' || page === 'links' || page === 'redirects' ?
                <MarketingEditor section={page} site={content.value} initial={settings.value} base={base} articles={library.value}
                  oauthError={panel === 0 && google === 'error'}
                  busy={busy} onDirty={setDirty} onSave={marketing => persist('marketing', { marketing })}/> :
              <SiteEditor site={content.value} section={page} onDirty={setDirty}
                onSave={site => persist('site', { site })}/>}
          </div>
        </main>
      </div>
    </div>
  </MotionConfig>
}

function Overview({ articles, site, navigate }: { articles: Article[]; site: Site; navigate: Navigate }) {
  const published = articles.filter(post => post.published).length
  const counts: [string, string, LucideIcon, number][] = [
    ['blog','Published articles', Newspaper, published], ['blog','Drafts',FilePenLine,articles.length - published],
    ['services','Services',Headset,site.services.length], ['campaigns','Campaigns',Megaphone,site.campaigns.length],
  ]
  const actions: [string, string, LucideIcon][] = [
    ['home','Edit homepage',House], ['gallery','Manage images',Images],
    ['jobs','Manage vacancies',BriefcaseBusiness], ['company','Company details',Building2],
  ]
  return <div className="a-overview">
    <div className="a-banner a-card">
      <Waves/>
      <div><span className="a-kicker">{site.name}</span>
        <h1 className="a-heading">Website overview<span>.</span></h1>
        <button className="a-btn primary" onClick={() => navigate('blog', 'new')}><Plus size={18}/>New article</button>
      </div>
    </div>
    <div className="a-counts">
      {counts.map(([key,label,Icon,count], index) => <button className="a-card" key={label}
        onClick={() => navigate(key, key === 'blog' ? (index ? '#drafts' : '#published') : '')}
        style={{ animationDelay: (index + 1)*.065 + 's' }}>
        <span><Icon size={18}/>{label}</span><strong>{count}</strong><ArrowUpRight size={18}/>
      </button>)}
    </div>
    <div className="a-lower">
      <section className="a-card a-stories">
        <div><h2>Recent articles</h2><button onClick={() => navigate('blog')}>View all <ArrowRight size={15}/></button></div>
        {articles.slice(0,5).map(post => <button key={post.slug} onClick={() => navigate('blog', post.slug)}>
          <span className="a-cover"><Cover slug={post.slug} cover={post.cover}/></span>
          <span className="a-title">{post.title}<small>{post.category}</small></span>
          <span className="a-state" data-live={post.published}>{post.published ? 'Published' : 'Draft'}</span>
          <Pencil size={14}/>
        </button>)}
        {!articles.length && <p className="a-muted">Your articles will appear here.</p>}
      </section>
      <section className="a-card a-quick">
        <h2>Quick actions</h2>
        {actions.map(([key,label,Icon]) => <button key={key} onClick={() => navigate(key)}>
          <span><Icon size={17}/></span>{label}<ChevronRight size={16}/>
        </button>)}
      </section>
    </div>
  </div>
}

function Account() {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { password, replacement, confirm } = Object.fromEntries(new FormData(event.currentTarget))
    if (replacement !== confirm) return setError('The new passwords do not match.')
    setBusy(true)
    try {
      await request('password', { password, replacement })
      location.replace('/admin/login')
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return <div className="a-account">
    <span className="a-kicker"><ShieldCheck size={16}/>Admin</span>
    <h1 className="a-heading">Account settings</h1>
    <form method="post" className="a-card" onSubmit={change}>
      <div><h2>Change password</h2>
      <p className="a-muted">Changing your password signs you out on all devices.</p></div>
      <input type="text" hidden name="username" value="admin" autoComplete="username" readOnly/>
      <Password label="Current password"/>
      <Password label="New password" name="replacement"/>
      <Password label="Confirm new password" name="confirm"/>
      {error && <p role="alert" className="a-error">{error}</p>}
      <button className="a-btn primary" disabled={busy}>Change password and sign out</button>
    </form>
  </div>
}
