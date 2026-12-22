'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Image from 'next/image'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import {
  Activity, AlertCircle, ArrowDown, ArrowUp, BriefcaseBusiness, Check, ChevronDown,
  Headphones, HeartPulse, Hospital, ImagePlus, LoaderCircle, Network, PhoneOutgoing,
  Plus, RotateCcw, Save, ShieldCheck, Store, Trash2, Upload, UsersRound, type LucideIcon,
} from 'lucide-react'
import type { Site } from '@/shared/content'
import { getValue, isImagePath, records, sections, setValue, validate } from '@/shared/content-schema.mjs'
import { uploadImage } from './api'
import s from './SiteEditor.module.css'

type Props = {
  site: Site
  section: string
  onSave: (site: Site) => Promise<void>
  onDirty: (value: boolean) => void
}

type Field = (typeof sections)[number]['fields'][number]
type Issue = { message: string; section?: string; index?: number; field?: string }
type Value = string | number | boolean
const icons: Record<string, LucideIcon> = {
  headphones: Headphones, phone: PhoneOutgoing, network: Network, heart: HeartPulse,
  shield: ShieldCheck, activity: Activity, hospital: Hospital, store: Store, users: UsersRound,
}
const placements = ['Careers and Blog', 'About and Blog', 'Services and Blog']
const fileTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const fieldId = (id: number, key: string) => 'content-' + id + '-' + key

function Control({ id, field, value, error, onChange }: {
  id: string
  field: Field
  value: Value | undefined
  error?: string
  onChange: (value: Value) => void
}) {
  const { key, type, label, optional, max, choices } = field
  const props = {
    id,
    name: key || 'value',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? id + '-error' : undefined,
  }
  const text = String(value ?? '')
  const long = type === 'textarea'
  const wide = long || type === 'url' || key === 'map' || key === '0' || key === 'about'
  return (
    <div className={s.field} data-wide={wide}>
      {type === 'checkbox' ? (
        <label className={s.check}>
          <input {...props} type="checkbox" checked={value === true} onChange={e => onChange(e.target.checked)} />
          {label}
        </label>
      ) : (
        <>
          <div className={s.caption}>
            <label htmlFor={id}>{label}</label>
            {optional && <span>Optional</span>}
            {(long || key.startsWith('headline.')) && <span>{text.length} / {max}</span>}
          </div>
          {choices ? (
            <select {...props} value={text} required onChange={e => onChange(e.target.value)}>
              {choices.map(choice => <option key={choice} value={choice}>{choice}</option>)}
            </select>
          ) : long ? (
            <textarea {...props} value={text} rows={max > 400 ? 4 : 3} maxLength={max}
              required={!optional} onChange={e => onChange(e.target.value)} />
          ) : (
            <input {...props} type={type === 'id' ? 'text' : type} value={text}
              maxLength={max} required={!optional && type !== 'id'} readOnly={type === 'id'}
              onChange={e => onChange(type === 'number' && e.target.value ? Number(e.target.value) : e.target.value)} />
          )}
        </>
      )}
      {error && <p className={s.error} id={id + '-error'}>{error}</p>}
    </div>
  )
}

function ImageInput({ image, busy, disabled, onFile }: {
  image: Site['gallery'][number]
  busy: boolean
  disabled: boolean
  onFile: (file: File) => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const [failed, setFailed] = useState('')
  const [dragging, setDragging] = useState(false)
  const src = image.src.trim()
  const preview = isImagePath(src) && failed !== src
  return (
    <div className={s.media}>
      <button className={s.upload} type="button" data-dragging={dragging} disabled={disabled}
        onClick={() => file.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault()
          setDragging(false)
          const selected = e.dataTransfer.files[0]
          if (selected && !disabled) onFile(selected)
        }}>
        {preview ? (
          <Image key={src} src={src} alt={image.alt} fill unoptimized onError={() => setFailed(src)} />
        ) : (
          <span className={s.placeholder}>
            <ImagePlus size={28} />
            {src ? 'Preview unavailable' : 'Drop an image here'}
          </span>
        )}
        <span className={s.uploadLabel}>
          {busy ? <LoaderCircle size={16} className={s.spinner} /> : <Upload size={16} />}
          {busy ? 'Uploading…' : preview ? 'Replace image' : 'Upload image'}
        </span>
      </button>
      <input type="file" hidden ref={file} accept={fileTypes.join(',')} aria-label="Choose image"
        onChange={e => {
          const selected = e.target.files?.[0]
          e.target.value = ''
          if (selected) onFile(selected)
        }} />
      <p>JPG, PNG, WebP or AVIF · Up to 5 MB</p>
    </div>
  )
}

function HeadlinePreview({ site }: { site: Site }) {
  return (
    <aside className={s.preview} aria-label="Headline preview">
      <div className="a-kicker">Headline preview</div>
      <div>{site.home.headline.map((line, index) => <span key={index}>{line || '…'}</span>)}</div>
      <p>{site.home.description}</p>
    </aside>
  )
}

function vacancyStatus(job: Site['jobs'][number]) {
  if (!job.verified) return 'Unpublished'
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Karachi' }).format(new Date())
  return job.deadline && job.deadline < today ? 'Expired' : 'Approved'
}

export default function SiteEditor({ site, section, onSave, onDirty }: Props) {
  const schema = sections.find(item => item.key === section)!
  const { fields, item, min = 0 } = schema
  const gallery = section === 'gallery'
  const simple = fields[0].key === ''
  const collapsible = item && !simple && !gallery
  const [draft, setDraft] = useState<Site | null>(null)
  const data = draft ?? site
  const rows = records(data, schema) as unknown[]
  // Persist row identity across moves, including lists of plain strings.
  const [ids, setIds] = useState(() => rows.map((_, i) => i))
  const nextId = useRef(rows.length)
  const [open, setOpen] = useState<number | null>(0)
  const [issue, setIssue] = useState<Issue | null>(null)
  const [upload, setUpload] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const busy = saving || upload !== null
  const changed = draft !== null && JSON.stringify(site) !== JSON.stringify(draft)
  const dirty = changed || upload !== null
  useEffect(() => { onDirty(dirty) }, [dirty, onDirty])

  function edit(change: (list: unknown[]) => void) {
    const copy = structuredClone(data)
    change(records(copy, schema))
    setDraft(copy)
    setIssue(null)
    setSaved(false)
  }

  function focusField(id: number, key: string) {
    setOpen(id)
    requestAnimationFrame(() => {
      const control = document.getElementById(fieldId(id, key))
      control?.focus({ preventScroll: true })
      control?.scrollIntoView({ block: 'center' })
    })
  }

  function add() {
    const id = nextId.current++
    const first = fields[0].key
    edit(list => {
      list.push(simple ? '' : first === '0' ? [] : {})
      for (const field of fields) {
        if (field.optional) continue
        const value = field.type === 'checkbox' ? false :
          field.type === 'id' ? crypto.randomUUID() : (field.choices?.[0] ?? '')
        setValue(list, list.length - 1, field.key, value)
      }
    })
    setIds([...ids, id])
    focusField(id, first === 'id' ? 'title' : first)
  }

  function move(index: number, to: number) {
    const reorder = (list: unknown[]) => list.splice(to, 0, ...list.splice(index, 1))
    const order = ids.slice()
    reorder(order)
    setIds(order)
    edit(reorder)
  }

  function confirmChange() {
    dialog.current?.close()
    if (removing === null) {
      setDraft(null)
      setIds((records(site, schema) as unknown[]).map((_, i) => i))
      setOpen(0)
      setIssue(null)
    } else {
      const remaining = ids.filter((_, index) => index !== removing)
      edit(list => list.splice(removing, 1))
      setIds(remaining)
      if (ids[removing] === open) setOpen(remaining[removing] ?? remaining.at(-1) ?? null)
      if (!remaining.length) requestAnimationFrame(() => addButton.current?.focus())
    }
  }

  async function sendFile(file: File, index: number) {
    setIssue(null)
    setUpload(index)
    try {
      if (!fileTypes.includes(file.type) || file.size > 5 * 1024 * 1024)
        throw new Error('Choose a JPG, PNG, WebP or AVIF up to 5 MB.')
      const src = await uploadImage(file)
      if (!isImagePath(src)) throw new Error('The server did not return a valid image path.')
      edit(list => setValue(list, index, 'src', src))
    } catch (error) {
      setIssue({ section, field: 'src', index, message: error instanceof Error ? error.message : 'Upload failed.' })
    } finally {
      setUpload(null)
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy || !changed) return
    // Validation trims strings and removes empty optional fields.
    const copy = structuredClone(data)
    const problem: Issue | undefined = validate(copy)
    if (problem) {
      setIssue(problem)
      if (problem.section === section && problem.index !== undefined && problem.field !== undefined)
        focusField(ids[problem.index], problem.field)
      return
    }
    setSaving(true)
    setIssue(null)
    try {
      await onSave(copy)
      setDraft(null)
      setSaved(true)
    } catch (error) {
      setIssue({ message: error instanceof Error ? error.message : 'Unable to save changes.' })
    } finally {
      setSaving(false)
    }
  }

  const status = saving ? 'Saving…' : upload !== null ? 'Uploading…' : changed ? 'Unsaved changes' :
    saved ? 'Changes saved' : 'Up to date'

  return (
    <MotionConfig reducedMotion="user">
      <form className={s.editor} onSubmit={save} noValidate autoComplete="off">
        <div className={s.header}>
          <div>
            <p className="a-kicker">Site content</p>
            <h1 className="a-heading">{schema.label}</h1>
            <p className={'a-muted ' + s.note}>{schema.note}</p>
          </div>
          {item && (
            <button ref={addButton} type="button" className={dirty ? 'a-btn' : 'a-btn primary'}
              onClick={add} disabled={busy || rows.length >= 100}>
              <Plus size={17} /> Add {item}
            </button>
          )}
        </div>
        {!rows.length && (
          <div className={'a-card ' + s.empty}>
            <BriefcaseBusiness size={32} strokeWidth={1.5} />
            <h2>No vacancies yet</h2>
            <p className="a-muted">Applicants can still register their interest on Careers.</p>
          </div>
        )}
        <fieldset disabled={busy} className={s.list} aria-label={schema.label}>
          <AnimatePresence initial={false}>
            {rows.map((row, index) => {
              const id = ids[index]
              const expanded = !collapsible || id === open
              const Icon = !simple && icons[getValue(row, 'icon')]
              const title = item && !simple && getValue(row, fields[0].key === '0' ? '0' : 'title')
              const detail = gallery ? placements[index] : section === 'jobs' ?
                vacancyStatus(data.jobs[index]) : section === 'campaigns' ? data.campaigns[index].category : ''
              const label = item + ' ' + (index + 1)
              const control = (field: Field) => (
                <Control key={field.key} id={fieldId(id, field.key)} field={field}
                  value={getValue(row, field.key)}
                  error={issue?.section === section && issue.index === index && issue.field === field.key ?
                    issue.message : undefined}
                  onChange={value => edit(list => setValue(list, index, field.key, value))} />
              )
              const heading = (
                <>
                  {Icon && <Icon size={19} />}
                  <span>{title || 'New ' + item}</span>
                  {detail && <small>{detail}</small>}
                  {collapsible && <ChevronDown size={17} />}
                </>
              )
              return (
                <motion.div key={id} layout="position" layoutDependency={ids}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }} className={'a-card ' + s.entry}
                  role="group" aria-label={item ? label : schema.label}>
                  {item && (
                    <div className={s.row}>
                      <span className={s.order}>{String(index + 1).padStart(2, '0')}</span>
                      {simple ? control(fields[0]) : collapsible ? (
                        <button type="button" className={s.summary} aria-expanded={expanded}
                          onClick={() => setOpen(expanded ? null : id)}>{heading}</button>
                      ) : <div className={s.summary}>{heading}</div>}
                      <div className={s.tools}>
                        <button type="button" className="a-icon" title="Move up" aria-label={'Move ' + label + ' up'}
                          disabled={!index} onClick={() => move(index, index - 1)}><ArrowUp size={16} /></button>
                        <button type="button" className="a-icon" title="Move down" aria-label={'Move ' + label + ' down'}
                          disabled={index === rows.length - 1} onClick={() => move(index, index + 1)}><ArrowDown size={16} /></button>
                        <button type="button" className="a-icon" aria-label={'Remove ' + label}
                          title={rows.length <= min ? 'Keep at least ' + min : 'Remove'}
                          disabled={rows.length <= min} onClick={() => {
                            setRemoving(index)
                            dialog.current?.showModal()
                          }}><Trash2 size={16} /></button>
                      </div>
                    </div>
                  )}
                  {expanded && !simple && (
                    <div className={s.body} data-gallery={gallery}>
                      {gallery && <ImageInput image={data.gallery[index]} disabled={busy} busy={upload === index}
                        onFile={file => sendFile(file, index)} />}
                      {section === 'home' ? (
                        <>
                          <div className={s.hero}>
                            <div className={s.stack}>{fields.slice(0, 3).map(control)}</div>
                            <HeadlinePreview site={data} />
                          </div>
                          <div className={s.grid}>{fields.slice(3).map(control)}</div>
                        </>
                      ) : (
                        <div className={gallery ? s.stack : s.grid}>{fields.map(control)}</div>
                      )}
                    </div>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
        </fieldset>
        <div className={s.toolbar}>
          {issue && <p role="alert" className={s.error}><AlertCircle size={16} />{issue.message}</p>}
          <div className={s.buttons}>
            <div role="status" className={s.status} data-dirty={dirty}>
              {busy ? <LoaderCircle size={16} className={s.spinner} /> : dirty ? <i /> : <Check size={16} />}
              {status}
            </div>
            <button className="a-btn" type="button" aria-label="Revert changes" title="Revert changes"
              disabled={!changed || busy} onClick={() => { setRemoving(null); dialog.current?.showModal() }}>
              <RotateCcw size={16} /><span>Revert</span>
            </button>
            <button className="a-btn primary" type="submit" disabled={!changed || busy}>
              <Save size={16} />Save changes
            </button>
          </div>
        </div>
        <dialog ref={dialog} className={'a-card ' + s.confirm} aria-labelledby="confirm-edit">
          <h2 id="confirm-edit">{removing === null ? 'Revert changes?' : 'Remove ' + item + ' ' + (removing + 1) + '?'}</h2>
          <p className="a-muted">{removing === null ?
            'You’ll lose all unsaved edits to this section.' : 'Save changes to remove this ' + item + ' from the site.'}</p>
          <div className={s.buttons}>
            <button type="button" className="a-btn" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="button" className="a-btn danger" onClick={confirmChange}>
              {removing === null ? 'Revert' : 'Remove'}
            </button>
          </div>
        </dialog>
      </form>
    </MotionConfig>
  )
}
