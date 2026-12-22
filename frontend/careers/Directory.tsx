'use client'

import { memo, useEffect, useMemo, useState, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Heart, Search, ArrowDownRight } from 'lucide-react'
import type { Job } from '@/shared/content'
import { brandName } from '@/shared/public-site'
import { applicationPositions } from '@/shared/forms'
import { useSite } from '@/frontend/components/SiteContext'
import { Label } from '@/frontend/components/ui'
import { ApplicationForm } from '@/frontend/components/Forms'
import controls from '@/frontend/components/DirectoryControls.module.css'

const key = 'callco-saved'
const waveform = [
  5, 9, 18, 30, 16, 8, 22, 46, 76, 45, 24, 42, 86, 100, 69, 33, 17, 42, 68, 49, 21, 10, 24, 36, 17, 8, 5,
]
// A search keystroke should not rerender the upload controller and application fields.
const RoleApplication = memo(ApplicationForm)

export function Directory({ jobs }: { jobs: Job[] }) {
  const site = useSite()
  const [position, choose] = useState('General interest')
  const [selectionId, select] = useState(0)
  const [category, filter] = useState('All')
  const [term, search] = useState('')
  const [saved, save] = useState<string[]>([])
  const [holding, hold] = useState(false)
  const [pause, setPause] = useState(false)
  const reduce = useReducedMotion()
  const timer = useRef<number>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const positions = useMemo(() => applicationPositions(jobs, site.interests), [jobs, site.interests])
  const categories = [
    'All',
    ...new Set(jobs.length ? jobs.map((j) => j.category) : ['Calling', 'Business support']),
    'Saved',
  ]
  const entries = useMemo(() => {
    const roles: { id: string; name: string; group: string; job?: Job }[] = jobs.length
      ? jobs.map((job) => ({ id: job.id, name: job.title, job, group: job.category }))
      : site.interests.map((name) => ({
          id: name,
          name,
          group: /human resources|virtual assistant/i.test(name) ? 'Business support' : 'Calling',
        }))
    return roles.map(({ name, group, job, id }) => ({
      id,
      name,
      group,
      job,
      searchable: [name, group, job?.location, job?.arrangement, job?.shift].join(' ').toLowerCase(),
    }))
  }, [jobs, site.interests])
  useEffect(() => {
    const syncMotion = () => setPause(document.documentElement.hasAttribute('data-paused'))
    syncMotion()
    document.addEventListener('callco-motion', syncMotion)
    try {
      const items = JSON.parse(localStorage.getItem(key) || '[]')
      if (Array.isArray(items)) save(items.filter((i) => typeof i === 'string'))
    } catch {}
    return () => {
      document.removeEventListener('callco-motion', syncMotion)
      clearTimeout(timer.current)
    }
  }, [])
  function update(items: string[]) {
    save(items)
    try {
      localStorage.setItem(key, JSON.stringify(items))
    } catch {}
  }
  function cancel() {
    clearTimeout(timer.current)
    hold(false)
  }
  function clear() {
    hold(true)
    timer.current = window.setTimeout(() => {
      update([])
      hold(false)
    }, 950)
  }
  const query = term.trim().toLowerCase()
  const matching = entries.filter(
    (e) =>
      (category === 'All' || category === e.group || (category === 'Saved' && saved.includes(e.id))) &&
      e.searchable.includes(query),
  )
  return (
    <>
      <section id="directory" className="role-directory section">
        <div className="wrap">
          <div className="role-intro" data-reveal>
            <div>
              <Label>Career directory</Label>
              <h2>{jobs.length ? 'Open positions.' : 'Areas of interest.'}</h2>
              {!jobs.length && (
                <p className="lead mt-5">
                  There are no confirmed openings right now. Choose an area below to register for future
                  opportunities.
                </p>
              )}
            </div>
            <div className="role-wave" aria-hidden="true">
              {waveform.map((height, i) => (
                <i key={i} style={{ height: height + '%' }} />
              ))}
            </div>
          </div>
          <div className={`role-controls ${controls.toolbar}`} data-reveal>
            <div className="role-cats" role="group" aria-label="Filter career areas">
              {categories.map((c) => (
                <motion.button
                  key={c}
                  type="button"
                  tabIndex={0}
                  aria-pressed={category === c}
                  data-saved={
                    (c === 'Saved' && entries.some((entry) => saved.includes(entry.id))) || undefined
                  }
                  onClick={() => filter(c)}
                  whileTap={reduce || pause ? undefined : { scaleX: 1.03, scaleY: 0.88 }}
                >
                  {category === c && (
                    <motion.span
                      layoutId="choice"
                      layoutDependency={category}
                      transition={
                        reduce || pause ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }
                      }
                    />
                  )}
                  {c}
                </motion.button>
              ))}
            </div>
            <label className={controls.search}>
              <Search size={20} />
              <input
                ref={input}
                type="search"
                placeholder="Search roles"
                aria-label="Search roles"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
          <p className="sr-only" role="status">
            {matching.length} results
          </p>
          {matching.map(({ id, name, job, group }) => {
            const marked = saved.includes(id)
            return (
              <article key={id} className={`role ${controls.result}`} data-reveal data-saved={marked}>
                <div>
                  <span className="micro">{group}</span>
                  <h3>{name}</h3>
                  {job && (
                    <dl>
                      {Object.entries({
                        Location: job.location,
                        Arrangement: job.arrangement,
                        Shift: job.shift,
                        Experience: job.experience,
                        Deadline: job.deadline,
                        Salary: job.salary,
                      }).map(
                        ([name, value]) =>
                          value && (
                            <div key={name}>
                              <dt>{name}</dt>
                              <dd>{value}</dd>
                            </div>
                          ),
                      )}
                    </dl>
                  )}
                </div>
                <div className="role-actions">
                  <button
                    type="button"
                    className="icon-button like"
                    aria-label={'Save ' + name}
                    aria-pressed={marked}
                    onClick={() => update(marked ? saved.filter((s) => s !== id) : [...saved, id])}
                  >
                    <Heart size={20} />
                    <Heart size={20} fill="currentColor" />
                  </button>
                  <a
                    className="text-link"
                    href="#apply"
                    aria-label={(job ? 'Apply for ' : 'Register interest in ') + name}
                    onClick={() => {
                      choose(name)
                      select((i) => i + 1)
                    }}
                  >
                    {job ? 'Apply' : 'Register interest'} <ArrowDownRight size={18} />
                  </a>
                </div>
              </article>
            )
          })}
          {!matching.length && (
            <div className={`role-empty py-8 ${controls.result}`}>
              {category === 'Saved' && !term ? <Heart aria-hidden="true" /> : <Search aria-hidden="true" />}
              <h3>{category === 'Saved' && !term ? 'No saved roles yet.' : 'No matching roles.'}</h3>
              <button
                className="text-link mt-3"
                onClick={() => {
                  filter('All')
                  search('')
                  input.current?.focus()
                }}
              >
                Show all roles
              </button>
            </div>
          )}
          {category === 'Saved' && saved.length > 0 && (
            <div className="mt-6">
              <button
                className={'clear-roles ' + (holding ? 'holding' : '')}
                type="button"
                onPointerDown={(e) => {
                  if (e.button === 0) clear()
                }}
                onPointerLeave={cancel}
                onPointerUp={cancel}
                onPointerCancel={cancel}
                onKeyDown={(e) => {
                  if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) clear()
                }}
                onKeyUp={cancel}
                onBlur={cancel}
              >
                Hold to clear saved roles
              </button>
              <p className="text-muted mt-3">You can also remove each role using its heart button.</p>
            </div>
          )}
        </div>
      </section>
      <section className="application wrap grid12 section" id="apply">
        <div data-reveal>
          <Label>{jobs.length ? 'Apply to ' + brandName(site) : 'Register your interest'}</Label>
          <h2>
            Tell us about <span className="ink">yourself.</span>
          </h2>
          <p className="lead mt-6">
            Choose a role or send a general application. Share a little about your experience and the kind
            of work you’re looking for.
          </p>
        </div>
        <div data-reveal>
          <RoleApplication positions={positions} position={position} selectionId={selectionId} />
        </div>
      </section>
    </>
  )
}
