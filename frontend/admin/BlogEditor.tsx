'use client'

import { useRef, useState } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ExternalLink, Eye, FileText, Globe,
  ImageUp, ListPlus, Pencil, Plus, Quote, Save, Search, Trash2, X,
} from 'lucide-react'
import { preview, type Article } from '@/shared/blog'
import { articleSchema, bundledCovers, categories } from '@/shared/post-schema'
import { Cover } from '../blog/Cover'
import { Story } from '../blog/Story'
import { uploadImage } from './api'
import s from './blog-editor.module.css'

type Props = {
  articles: Article[]
  initial?: string
  onSave: (article: Article, originalSlug?: string) => Promise<void>
  onDelete: (slug: string) => Promise<void>
  onDirty: (value: boolean) => void
}
type Section = Article['sections'][number]
const blankSection = (): Section => ({ heading: '', paragraphs: [''] })
const newArticle = (): Article => ({
  title: '', slug: '', category: 'Customer care', summary: '', intro: '',
  sections: [blankSection()], published: false,
})

function slugify(title: string) {
  return title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 110).replace(/^-|-$/g, '')
}

function Status({ published }: { published: boolean }) {
  return <span className={s.status} data-live={published}>{published ? 'Published' : 'Draft'}</span>
}

export default function BlogEditor({ articles, initial, onSave, onDelete, onDirty }: Props) {
  const [active, setActive] = useState(initial)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(initial === '#drafts' ? 'Drafts' : initial === '#published' ? 'Published' : 'All')
  const [notice, setNotice] = useState('')
  const selected = articles.find(post => post.slug === active)
  function open(slug: string, message = '') {
    setActive(slug)
    setNotice(message)
    onDirty(false)
    if (message) {
      setQuery('')
      setFilter('All')
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  if (active === 'new' || selected) return (
    <Writer original={selected} onSave={onSave} onDelete={onDelete} onDirty={onDirty}
      close={message => open('', message)} />
  )

  const visible = articles.filter(post => {
    if (filter !== 'All' && post.published !== (filter === 'Published')) return false
    return [post.title, post.slug, post.category, post.summary].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })
  return (
    <div className={s.editor}>
      <div className={s.head}>
        <div><p className="a-kicker">Publishing</p><h1 className="a-heading">Blog</h1></div>
        <button className="a-btn primary" onClick={() => open('new')}><Plus size={17} />New article</button>
      </div>
      {notice && <p className={s.notice} role="status"><Check size={17} />{notice}</p>}
      <div className={s.toolbar}>
        <div className={s.filters} role="group" aria-label="Filter articles">
          {['All', 'Published', 'Drafts'].map(name => (
            <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
              {name} <span>{name === 'All' ? articles.length :
                articles.filter(post => post.published === (name === 'Published')).length}</span>
            </button>
          ))}
        </div>
        <div className={s.search}>
          <Search size={17} aria-hidden />
          <input type="search" aria-label="Search articles" placeholder="Search articles"
            value={query} onChange={event => setQuery(event.target.value)} />
        </div>
      </div>
      <ul className={s.list}>
        {visible.map((post, i) => (
          <li key={post.slug} style={{ animationDelay: Math.min(i, 8) * 35 + 'ms' }}>
            <button className={s.row} onClick={() => open(post.slug)} aria-label={'Edit ' + post.title}>
              <span className={s.thumb}><Cover slug={post.slug} cover={post.cover} /></span>
              <span className={s.copy}>
                <strong>{post.title}</strong>
                <span>{post.category} · {preview(post).minutes} min read</span>
              </span>
              <Status published={post.published} />
              <Pencil size={16} />
            </button>
            {post.published && <a className="a-icon" href={'/blog/' + post.slug} target="_blank"
              rel="noopener noreferrer" aria-label={'View ' + post.title}><ExternalLink size={16} /></a>}
          </li>
        ))}
      </ul>
      {!visible.length && <div className={s.empty}>
        <FileText size={28} />
        {articles.length ? 'No articles match these filters.' : 'Create your first article to get started.'}
        {!!articles.length && <button className="a-btn" onClick={() => {
          setQuery('')
          setFilter('All')
        }}>Clear filters</button>}
      </div>}
    </div>
  )
}

function Writer({ original, onSave, onDelete, onDirty, close }: Omit<Props, 'articles' | 'initial'> & {
  original?: Article
  close: (notice?: string) => void
}) {
  const [post, setPost] = useState(original ?? newArticle)
  const [customSlug, setCustomSlug] = useState(!!original)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFieldSetElement>(null)

  function change(values: Partial<Article>) {
    setPost(current => ({ ...current, ...values }))
    setDirty(true)
    onDirty(true)
    setError('')
  }
  async function run(label: string, action: () => Promise<void>) {
    if (busy) return
    setError('')
    setBusy(label)
    try {
      await action()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Please try again.')
    } finally {
      setBusy('')
    }
  }
  function save(published: boolean) {
    const parsed = articleSchema.safeParse({ ...post, published })
    if (!parsed.success) {
      const { path, message } = parsed.error.issues[0]
      setError((path[0] === 'sections' && typeof path[1] === 'number' ? 'Section ' + (path[1] + 1) + ' · ' : '') + message)
      const target = form.current?.elements.namedItem(path.join('.'))
      if (target instanceof HTMLElement) target.focus()
      return
    }
    if (post.published && !published && !window.confirm('Unpublish this article and save your changes as a draft?')) return
    if (original?.published && published && post.slug !== original.slug &&
      !window.confirm('Changing the slug will break links to the old address. Save this new address?')) return
    run('Saving…', async () => {
      await onSave(parsed.data, original?.slug)
      close(published ? (post.published ? 'Article updated.' : 'Article published.') :
        (post.published ? 'Article unpublished and saved as a draft.' : 'Draft saved.'))
    })
  }
  function move(index: number, direction: number) {
    const items = [...post.sections]
    const [item] = items.splice(index, 1)
    items.splice(index + direction, 0, item)
    change({ sections: items })
  }

  return (
    <div className={s.editor}>
      <fieldset ref={form} disabled={!!busy}>
        <div className={s.head}>
          <button className={s.back} onClick={() => {
            if (!dirty || window.confirm('Discard unsaved changes?')) close()
          }}><ArrowLeft size={16} /> All articles</button>
          <Status published={post.published} />
        </div>
        <h1 className="a-heading">{original ? 'Edit article' : 'New article'}</h1>
        <div className={s.grid}>
          <div className={s.stack}>
            <div className={`a-card ${s.panel}`}>
              <label>Title
                <input name="title" placeholder="Article title" value={post.title} maxLength={160} onChange={e =>
                  change({ title: e.target.value, ...(!customSlug && { slug: slugify(e.target.value) }) })} />
              </label>
              <label>Slug
                <input name="slug" value={post.slug} maxLength={110} placeholder="article-address"
                  autoCapitalize="none" spellCheck={false} onChange={e => {
                    setCustomSlug(true)
                    change({ slug: e.target.value })
                  }} />
              </label>
              <span className={s.url}>/blog/{post.slug || '…'}</span>
              <label>Summary
                <textarea name="summary" rows={3} placeholder="A short description for the blog listing"
                  maxLength={500} value={post.summary} onChange={e => change({ summary: e.target.value })} />
              </label>
              <label>Introduction
                <textarea name="intro" rows={4} placeholder="Open the article…" maxLength={4000}
                  value={post.intro} onChange={e => change({ intro: e.target.value })} />
              </label>
            </div>
            {post.sections.map((section, i) => (
              <SectionFields key={i} section={section} index={i} count={post.sections.length}
                onMove={direction => move(i, direction)}
                onChange={changes => change({ sections: post.sections.map((item, j) => i === j ? { ...item, ...changes } : item) })}
                onRemove={() => {
                  if (window.confirm('Remove section ' + (i + 1) + ' and all its content?'))
                    change({ sections: post.sections.filter((_, j) => j !== i) })
                }} />
            ))}
            <button name="sections" className="a-btn" disabled={post.sections.length >= 24}
              onClick={() => change({ sections: [...post.sections, blankSection()] })}>
              <Plus size={17} />Add section
            </button>
          </div>
          <aside className={`a-card ${s.panel} ${s.aside}`}>
            <label>Category
              <select value={post.category} onChange={e => change({ category: e.target.value as Article['category'] })}>
                {categories.map(name => <option key={name}>{name}</option>)}
              </select>
            </label>
            <div>
              <h2>Cover image</h2>
              <div className={s.cover}><Cover slug={post.slug} cover={post.cover} /></div>
              <div className={s.choices}>
                {bundledCovers.map(({ src, label }) => (
                  <button key={src} title={label} aria-label={label} aria-pressed={post.cover === src}
                    onClick={() => change({ cover: src })}>
                    <Cover slug={post.slug} cover={src} />
                  </button>
                ))}
              </div>
            </div>
            <input ref={file} hidden type="file" aria-label="Upload cover image"
              accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => {
                const image = e.target.files?.[0]
                e.target.value = ''
                if (image) run('Uploading…', async () => change({ cover: await uploadImage(image) }))
              }} />
            <button className="a-btn" onClick={() => file.current?.click()}><ImageUp size={17} />Upload image</button>
            <span className={s.url}>JPG, PNG, WebP or AVIF up to 5 MB</span>
            {post.cover && <button className={s.back} onClick={() => change({ cover: undefined })}>
              <X size={15} />Use default cover
            </button>}
            {original && <button className="a-btn danger" onClick={() => {
              if (window.confirm('Permanently delete “' + original.title + '”? This cannot be undone.')) {
                run('Deleting…', async () => {
                  await onDelete(original.slug)
                  close('Article deleted.')
                })
              }
            }}><Trash2 size={15} />Delete article</button>}
          </aside>
        </div>
        <div className={s.save}>
          {error && <p role="alert">{error}</p>}
          <span role="status">{busy || (dirty ? 'Unsaved changes' : preview(post).minutes + ' min read')}</span>
          <button className="a-btn" onClick={() => modal.current?.showModal()}><Eye size={16} />Preview</button>
          <button className="a-btn" onClick={() => save(false)}>{post.published ? 'Unpublish' : 'Save draft'}</button>
          <button className="a-btn primary" onClick={() => save(true)}>
            {post.published ? <><Save size={16} />Save changes</> : <><Globe size={16} />Publish</>}
          </button>
        </div>
      </fieldset>
      <dialog ref={modal} className={s.preview} aria-label="Article preview">
        <div className={s.previewHead}>
          <span>{post.category} · {preview(post).minutes} min read</span>
          <button className="a-icon" aria-label="Close preview" onClick={() => modal.current?.close()}><X size={19} /></button>
        </div>
        <article>
          <h2>{post.title || 'Untitled article'}</h2>
          <div className={s.cover}><Cover slug={post.slug} cover={post.cover} /></div>
          <Story post={post} preview />
        </article>
      </dialog>
    </div>
  )
}

function SectionFields({ section, index, count, onChange, onRemove, onMove }: {
  section: Section
  index: number
  count: number
  onChange: (changes: Partial<Section>) => void
  onRemove: () => void
  onMove: (direction: number) => void
}) {
  const prefix = 'sections.' + index + '.'
  function fields(key: 'paragraphs' | 'steps', label: string) {
    const entries = section[key] ?? []
    return entries.map((value, i) => (
      <div key={key + i} className={s.field}>
        <label>{label} {i + 1}
          <textarea name={prefix + key + '.' + i} rows={key === 'steps' ? 2 : 3}
            maxLength={key === 'steps' ? 1200 : 5000} value={value}
            onChange={e => onChange({ [key]: entries.map((text, j) => i === j ? e.target.value : text) })} />
        </label>
        <button className="a-icon" aria-label={'Remove ' + label.toLowerCase() + ' ' + (i + 1)}
          onClick={() => onChange({ [key]: entries.filter((_, j) => i !== j) })}><X size={15} /></button>
      </div>
    ))
  }
  return (
    <section className={`a-card ${s.panel}`}>
      <div className={s.actions}>
        <h2>Section {index + 1}</h2>
        {index > 0 && <button className="a-icon" aria-label="Move section up" onClick={() => onMove(-1)}><ArrowUp size={16} /></button>}
        {index < count - 1 && <button className="a-icon" aria-label="Move section down" onClick={() => onMove(1)}><ArrowDown size={16} /></button>}
        <button className="a-icon" aria-label="Remove section" onClick={onRemove}><Trash2 size={15} /></button>
      </div>
      <label>Heading
        <input name={prefix + 'heading'} value={section.heading} maxLength={180}
          onChange={e => onChange({ heading: e.target.value })} />
      </label>
      {fields('paragraphs', 'Paragraph')}
      {fields('steps', 'Step')}
      {section.example !== undefined && <div className={s.field}>
        <label>Example
          <textarea name={prefix + 'example'} rows={3} maxLength={2000} value={section.example}
            onChange={e => onChange({ example: e.target.value })} />
        </label>
        <button className="a-icon" aria-label="Remove example" onClick={() => onChange({ example: undefined })}><X size={15} /></button>
      </div>}
      <div className={s.actions}>
        <button className="a-btn" name={prefix + 'paragraphs'} disabled={section.paragraphs.length >= 40}
          onClick={() => onChange({ paragraphs: [...section.paragraphs, ''] })}><Plus size={15} />Add paragraph</button>
        <button className="a-btn" disabled={(section.steps?.length ?? 0) >= 40}
          onClick={() => onChange({ steps: [...(section.steps ?? []), ''] })}><ListPlus size={15} />Add step</button>
        {section.example === undefined && <button className="a-btn" onClick={() => onChange({ example: '' })}>
          <Quote size={14} />Add example</button>}
      </div>
    </section>
  )
}
