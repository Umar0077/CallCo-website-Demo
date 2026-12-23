'use client'

import { memo, useEffect, useMemo, useState, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Heart, Search, ArrowDownRight, ChevronDown } from 'lucide-react'
import { activeJobs, type Job } from '@/shared/content'
import { brandName } from '@/shared/public-site'
import { applicationPositions } from '@/shared/forms'
import { useSite } from '@/frontend/components/SiteContext'
import { Label } from '@/frontend/components/ui'
import { ApplicationForm } from '@/frontend/components/Forms'
import controls from '@/frontend/components/DirectoryControls.module.css'
import { guides } from './roles'

const key = 'callco-saved'
const waveform = [
  5, 9, 18, 30, 16, 8, 22, 46, 76, 45, 24, 42, 86, 100, 69, 33, 17, 42, 68, 49, 21, 10, 24, 36, 17, 8, 5,
]
// A search keystroke should not rerender the upload controller and application fields.
const RoleApplication = memo(ApplicationForm)

const noOpenings = 'We have no confirmed openings right now. You can still register your interest so our recruitment team can consider you for future opportunities.'

export function Directory({ initialJobs }: { initialJobs: Job[] }) {
  const site = useSite()
  const [jobs, setJobs] = useState(initialJobs)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(initialJobs.length ? 'ready' : 'loading')
  const [attempt, retry] = useState(0)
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
  const vacancyStatus = useRef<HTMLDivElement>(null)
  const positions = useMemo(() => applicationPositions(jobs, site.interests), [jobs, site.interests])
  const categories = [
    'All',
    ...new Set(['Calling', 'Business support', ...jobs.map((j) => j.category)]),
    'Saved',
  ]
  const entries = useMemo(() => {
    const roles: { id: string; name: string; group: string; job?: Job }[] = [
      ...jobs.map((job) => ({ id: job.id, name: job.title, job, group: job.category })),
      ...site.interests.map((name) => ({
        id: name,
        name,
        group: /human resources|virtual assistant/i.test(name) ? 'Business support' : 'Calling',
      })),
    ]
    return roles.map(({ name, group, job, id }) => ({
      id,
      name,
      group,
      job,
      searchable: [name, group, job?.location, job?.arrangement, job?.shift].join(' ').toLowerCase(),
    }))
  }, [jobs, site.interests])
  // Refresh the server-rendered publication in case a prefetched page is stale.
  // A failed request never means that there are zero openings.
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    let active = true
    setStatus('loading')
    async function refresh() {
      try {
        const response = await fetch('/api/jobs', { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (!Array.isArray(data?.jobs)) throw new Error()
        if (!active) return
        setJobs(activeJobs({ ...site, jobs: data.jobs }))
        setStatus('ready')
      } catch {
        if (!active) return
        setJobs([])
        setStatus('failed')
      } finally {
        clearTimeout(timer)
      }
    }
    void refresh()
    return () => {
      active = false
      controller.abort()
      clearTimeout(timer)
    }
  }, [attempt, site])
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
  function register(name: string) {
    choose(name)
    select((i) => i + 1)
  }
  const query = term.trim().toLowerCase()
  const matching = entries.filter(
    (e) =>
      (category === 'All' || category === e.group || (category === 'Saved' && saved.includes(e.id))) &&
      e.searchable.includes(query),
  )
  return (
    <>
      <section id="roles" className="role-directory section">
        <div className="wrap" id="directory">
          <div className="role-intro" data-reveal>
            <div>
              <Label>Career directory</Label>
              <h2>Explore roles</h2>
              <div className="role-status" role="status" aria-atomic="true" tabIndex={-1} ref={vacancyStatus}>
                {status === 'loading' && (
                  <p className="role-loading"><progress aria-label="Checking vacancies" /> Checking current openings…</p>
                )}
                {status === 'failed' && (
                  <>
                    <p>We couldn’t load current openings. Try again or register your interest.</p>
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        vacancyStatus.current?.focus({ preventScroll: true })
                        retry((value) => value + 1)
                      }}
                    >
                      Retry
                    </button>
                  </>
                )}
                {status === 'ready' && (
                  <p>{jobs.length
                    ? `${jobs.length} confirmed ${jobs.length === 1 ? 'opening' : 'openings'}. You can also register your interest in future roles.`
                    : noOpenings}</p>
                )}
              </div>
              {!initialJobs.length && <noscript><p>{noOpenings}</p></noscript>}
              <a className="text-link" href="#apply" onClick={() => register('General interest')}>
                Send a general application <ArrowDownRight size={17} />
              </a>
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
            const guide = !job && guides.get(name)
            return (
              <article key={id} className={`role ${controls.result}`} data-reveal data-saved={marked}>
                <div>
                  <span className="micro">{job ? 'Current opening · ' : ''}{group}</span>
                  <h3>{name}</h3>
                  {guide && (
                    <>
                      <p>{guide.summary}</p>
                      <details>
                        <summary>
                          In your application <span className="sr-only">for {name}</span>
                          <ChevronDown size={17} />
                        </summary>
                        <p>{guide.tip}</p>
                      </details>
                    </>
                  )}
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
                    aria-label={(job ? 'Save opening for ' : 'Save ') + name}
                    aria-pressed={marked}
                    onClick={() => update(marked ? saved.filter((s) => s !== id) : [...saved, id])}
                  >
                    <Heart size={20} />
                    <Heart size={20} fill="currentColor" />
                  </button>
                  <a
                    className="text-link"
                    href="#apply"
                    aria-label={(job ? 'Apply now for ' : 'Register interest in ') + name}
                    onClick={() => register(name)}
                  >
                    {job ? 'Apply now' : 'Register interest'} <ArrowDownRight size={18} />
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
      <section className="wrap section grid12 career-arrangements" data-reveal>
        <h2>Working on site, remotely or at night</h2>
        <p className="lead">
          CallCo has recruited for both office-based and remote roles. Some U.S. campaigns involve
          evening or night shifts in Pakistan. The work arrangement and schedule depend on the opening.
          Include the hours you can work in Pakistan time and whether you can commute to Rehmanabad.
        </p>
      </section>
      <section className="career-guide">
        <div className="wrap section">
          <h2 data-reveal>A useful application in three steps</h2>
          <ol className="grid12">
            <li data-reveal>
              <h3>Choose an area</h3>
              <p>Pick a role or send a general application if you’re still deciding.</p>
            </li>
            <li data-reveal>
              <h3>Give one example</h3>
              <p>A customer conversation, a college project or a task in a family business can show how you listen and follow through.</p>
            </li>
            <li data-reveal>
              <h3>Check your details</h3>
              <p>Enter your phone number, city and availability. Attach a PDF CV up to 3 MB with no password. Leave out identity numbers and private medical or financial details.</p>
            </li>
          </ol>
        </div>
      </section>
      <section className="application wrap grid12 section" id="apply" tabIndex={-1}>
        <div data-reveal>
          <Label>Apply to {brandName(site)}</Label>
          <h2>
            Tell us about <span className="ink">yourself.</span>
          </h2>
          <p className="lead mt-6">
            Choose a role or send a general application. Use the message to share your availability in Pakistan time.
          </p>
        </div>
        <div data-reveal>
          <RoleApplication positions={positions} position={position} selectionId={selectionId} />
        </div>
      </section>
    </>
  )
}
