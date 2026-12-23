'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ArrowUpRight, ChevronRight, FileSearch, ListTree, RotateCcw } from 'lucide-react'
import type { Site } from '@/shared/content'
import type { Marketing } from '@/shared/marketing'
import { validCanonical, type PageSettings, type RobotsSettings } from '@/shared/page-settings'
import {
  crawlExclusions, pageRules, publicPages, resolvePage, type SeoArticle, type SeoPath,
} from '@/shared/page-meta'
import s from './PageSeo.module.css'

type Props = {
  site: Site
  origin: string
  settings: Marketing
  articles?: SeoArticle[]
  onChange: (patch: Partial<Marketing>) => void
}

function Toggle({ label, value, onChange, disabled }: {
  label: string; value?: boolean; onChange: (checked: boolean) => void; disabled?: boolean
}) {
  return (
    <label className={s.check}>
      <input type="checkbox" disabled={disabled} checked={!!value} onChange={e => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

function CrawlerSettings({ paths, settings, origin, onChange }: Pick<Props, 'settings' | 'origin' | 'onChange'> & {
  paths: SeoPath[]
}) {
  const { robots } = settings
  const excluded = crawlExclusions(paths, settings, origin)
  const listed = paths.filter(path => pageRules(path, settings, origin).inSitemap)
  const update = (patch: RobotsSettings) => onChange({ robots: { ...robots, ...patch } })
  return (
    <div className={s.stack}>
      <section className={'a-card ' + s.card}>
        <div className={s.row}>
          <h2>Robots.txt</h2>
          <a href="/robots.txt" target="_blank" rel="noreferrer">View file <ArrowUpRight size={15}/></a>
        </div>
        <p>Production rules for all crawlers. The admin and API paths stay blocked. Without a production site URL, the entire site stays blocked.</p>
        <Toggle label="Block short campaign links under /go/" value={robots?.blockCampaignLinks}
          onChange={blockCampaignLinks => update({ blockCampaignLinks })}/>
        <Toggle label="Block URLs with UTM tracking parameters" value={robots?.blockTrackingParameters}
          onChange={blockTrackingParameters => update({ blockTrackingParameters })}/>
        <p>Choose a page to block its exact path. Use noindex to remove a page from search results while allowing crawlers to read it.</p>
        <div className={s.preview}>
          <span>Production preview</span>
          <pre>{['User-agent: *', ...excluded.map(path => 'Disallow: ' + path), '', 'Sitemap: ' + origin + '/sitemap.xml'].join('\n')}</pre>
        </div>
      </section>
      <section className={'a-card ' + s.card}>
        <div className={s.row}>
          <h2>XML sitemap</h2>
          <a href="/sitemap.xml" target="_blank" rel="noreferrer">View sitemap <ArrowUpRight size={15}/></a>
        </div>
        <p>Publishing or unpublishing an article updates the sitemap automatically. Pages with another canonical URL, a crawl block or noindex are omitted.</p>
        <details>
          <summary>{listed.length} of {paths.length} public URLs included</summary>
          <pre>{listed.map(path => new URL(path, origin).href).join('\n')}</pre>
        </details>
        <h3>All published articles</h3>
        <Toggle label="Exclude all articles from the XML sitemap" value={robots?.excludeArticles}
          onChange={excludeArticles => update({ excludeArticles })}/>
        <Toggle label="Request noindex for all articles" value={robots?.noindexArticles}
          onChange={noindexArticles => update({ noindexArticles })}/>
        <Toggle label="Disable article and breadcrumb markup for all articles" value={robots?.disableArticleSchema}
          onChange={disableArticleSchema => update({ disableArticleSchema })}/>
        <p>These rules override individual article preferences. The blog directory has its own settings.</p>
      </section>
    </div>
  )
}

export function PageSeo({ site, origin, settings, articles = [], onChange }: Props) {
  const [selection, select] = useState<SeoPath | 'robots'>('/')
  const pages = publicPages(site, articles)
  const page = pages.find(item => item.path === selection) ?? pages[0]
  const { path } = page
  const isArticle = 'slug' in page
  const entry = settings.pages[path]
  const fields: PageSettings = entry ?? { title: '', description: '' }
  const info = resolvePage(site, page, settings, origin)
  const { robots } = settings
  const blocked = robots?.disallow?.includes(path)
  const canonicalError = !validCanonical(fields.canonical?.trim() || '')
  const targets = fields.focusKeywords?.split(',').map(word => word.trim()).filter(Boolean) ?? []
  const matches = targets.filter(word => (info.title + ' ' + info.description).toLowerCase().includes(word.toLowerCase()))
  const articleList = pages.filter(item => 'slug' in item)

  function update(changes: Partial<PageSettings>) {
    const next = { ...fields, ...changes }
    const pages = { ...settings.pages }
    if (Object.values(next).some(Boolean)) pages[path] = next
    else delete pages[path]
    onChange({ pages })
  }

  function crawlRule(disabled: boolean) {
    const disallow = (robots?.disallow ?? []).filter(item => item !== path)
    if (disabled) disallow.push(path)
    return { ...robots, disallow }
  }

  function resetPage() {
    const pages = { ...settings.pages }
    delete pages[path]
    onChange(blocked ? { pages, robots: crawlRule(false) } : { pages })
  }

  return (
    <div className={s.layout}>
      <aside className={s.side}>
        <button type="button" className={s.files} aria-pressed={selection === 'robots'} onClick={() => select('robots')}>
          <ListTree size={17}/> Robots &amp; sitemap
        </button>
        <div className={s.pages}>
          {pages.filter(item => !('slug' in item)).map(item => (
            <button type="button" key={item.path} aria-pressed={selection === item.path} onClick={() => select(item.path)}>
              <span>{item.label}</span>
              {(settings.pages[item.path] || robots?.disallow?.includes(item.path)) && <small>Edited</small>}
              <ChevronRight size={15}/>
            </button>
          ))}
        </div>
        {articleList.length > 0 && <div>
          <label htmlFor="seo-article">Published articles</label>
          <select id="seo-article" value={isArticle ? path : ''} onChange={e => select(e.target.value as SeoPath)}>
            <option disabled value="">Select an article</option>
            {articleList.map(item => (
              <option key={item.path} value={item.path}>{item.title}{settings.pages[item.path] ? ' · Edited' : ''}</option>
            ))}
          </select>
        </div>}
      </aside>
      {selection === 'robots'
        ? <CrawlerSettings paths={pages.map(item => item.path)} settings={settings} origin={origin} onChange={onChange}/>
        : <div className={s.stack} key={path}>
          <section className={'a-card ' + s.card}>
            <div className={s.row}>
              <h2>{page.label}</h2>
              <a href={path} target="_blank" rel="noreferrer">View page <ArrowUpRight size={15}/></a>
            </div>
            <div>
              <label htmlFor="page-title">SEO title <small>{info.title.length} characters with brand</small></label>
              <input id="page-title" value={fields.title} placeholder={page.title} maxLength={110}
                onChange={e => update({ title: e.target.value })}/>
            </div>
            <div>
              <label htmlFor="description">Meta description <small>{info.description.length} characters</small></label>
              <textarea id="description" value={fields.description} placeholder={page.description} maxLength={320}
                onChange={e => update({ description: e.target.value })}/>
            </div>
            <div>
              <label htmlFor="focus-keywords">Focus keywords <small>Editor only</small></label>
              <input id="focus-keywords" value={fields.focusKeywords ?? ''} placeholder="Separate phrases with commas" maxLength={240}
                onChange={e => update({ focusKeywords: e.target.value })}/>
              {targets.length > 0 && <p>{matches.length} of {targets.length} phrases appear in the title or description.</p>}
            </div>
            <div>
              <label htmlFor="canonical">Canonical URL</label>
              <input id="canonical" inputMode="url" maxLength={1024} value={fields.canonical ?? ''} placeholder={info.address}
                aria-invalid={canonicalError} onChange={e => update({ canonical: e.target.value })}/>
              {canonicalError ? <p role="alert">Use a public page path or an HTTPS address without credentials, parameters or fragments.</p>
                : <p>Leave blank for this page. Only point elsewhere if another URL is the original version of the same content.</p>}
            </div>
            <div className={s.preview}>
              <span><FileSearch size={15}/> Search preview</span>
              <small>{info.url}</small>
              <strong>{info.title}</strong>
              <p>{info.description}</p>
            </div>
            <div className={s.row}>
              <p>Empty fields use the defaults. Search engines may show a different snippet.</p>
              <button type="button" className="a-btn" onClick={resetPage} disabled={!entry && !blocked}>
                <RotateCcw size={15}/> Use defaults
              </button>
            </div>
          </section>

          <section className={'a-card ' + s.card}>
            <h2>Social sharing</h2>
            <p>Open Graph and X cards use the search title and description unless you enter a different message.</p>
            <div>
              <label htmlFor="og-title">Open Graph title</label>
              <input id="og-title" value={fields.ogTitle ?? ''} maxLength={140} placeholder={info.title}
                onChange={e => update({ ogTitle: e.target.value })}/>
            </div>
            <div>
              <label htmlFor="og-description">Open Graph description</label>
              <textarea id="og-description" value={fields.ogDescription ?? ''} maxLength={320} placeholder={info.description}
                onChange={e => update({ ogDescription: e.target.value })}/>
            </div>
            <div>
              <label htmlFor="og-image">Open Graph image</label>
              <select id="og-image" value={fields.ogImage ?? ''} onChange={e => update({ ogImage: e.target.value })}>
                <option value="">Automatic</option>
                {site.gallery.map(item => <option key={item.src} value={item.src}>{item.title}</option>)}
              </select>
              {fields.ogImage && !site.gallery.some(item => item.src === fields.ogImage) &&
                <p>The saved image left the gallery. The automatic image is in use.</p>}
            </div>
            <div className={s.preview}>
              <span>Social preview</span>
              <Image alt={info.image.alt ?? ''} width={600} height={315} unoptimized src={new URL(info.image.url).pathname}/>
              <strong>{info.ogTitle}</strong>
              <p>{info.ogDescription}</p>
            </div>
          </section>

          <section className={'a-card ' + s.card}>
            <h2>Indexing &amp; structured data</h2>
            <div>
              <label htmlFor="seo-schema">Schema markup</label>
              <select id="seo-schema" value={fields.schema ?? 'auto'} disabled={isArticle && robots?.disableArticleSchema}
                onChange={e => update({ schema: e.target.value === 'auto' ? undefined : e.target.value as PageSettings['schema'] })}>
                <option value="auto">Automatic</option>
                {path !== '/' && <option value="breadcrumbs">Breadcrumbs only</option>}
                <option value="off">Disable page markup</option>
              </select>
              <p>Automatic markup uses the published page content. The sitewide organization record stays in place.</p>
            </div>
            <Toggle label="Keep this page out of search results (noindex)" value={info.noindex}
              disabled={isArticle && robots?.noindexArticles} onChange={noindex => update({ noindex })}/>
            <Toggle label="Ask crawlers not to follow links (nofollow)" value={info.nofollow}
              onChange={nofollow => update({ nofollow })}/>
            <Toggle label="Exclude this page from the XML sitemap" value={!info.inSitemap}
              disabled={info.noindex || info.blocked || info.url !== info.address || (isArticle && robots?.excludeArticles)}
              onChange={excludeFromSitemap => update({ excludeFromSitemap })}/>
            {path !== '/' && <Toggle label="Block crawling in robots.txt" value={info.blocked}
              disabled={info.noindex} onChange={value => onChange({ robots: crawlRule(value) })}/>}
            <p>{info.noindex
              ? 'Crawling stays enabled so search engines can read noindex. This URL leaves the sitemap.'
              : info.blocked
                ? 'Blocking crawling removes this URL from the sitemap. Search engines may still list the URL.'
                : info.url !== info.address ? 'This URL leaves the sitemap because its canonical points elsewhere.'
                : info.inSitemap ? 'This URL is included in the XML sitemap.' : 'This URL is excluded from the XML sitemap.'}</p>
          </section>
        </div>}
    </div>
  )
}
