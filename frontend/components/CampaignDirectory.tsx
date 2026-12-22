'use client'

import { useId, useRef, useState, useSyncExternalStore } from 'react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { Search } from 'lucide-react'
import { brandName } from '@/shared/public-site'
import { useSite } from './SiteContext'
import { CampaignList, CampaignNotice, type Campaign } from './CampaignList'
import controls from './DirectoryControls.module.css'

function observePause(listener: () => void) {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, { attributeFilter: ['data-paused'] })
  return () => observer.disconnect()
}

export function CampaignDirectory({ campaigns }: { campaigns: Campaign[] }) {
  const site = useSite()
  const [active, setActive] = useState('All')
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const pause = useSyncExternalStore(
    observePause,
    () => document.documentElement.hasAttribute('data-paused'),
    () => false,
  )
  const reduceMotion = useReducedMotion()
  const id = useId()
  const groups = ['All', ...new Set(campaigns.map((item) => item.category))]
  const term = query.trim().toLowerCase()
  const entries = campaigns.filter(
    (item) =>
      (active === 'All' || active === item.category) &&
      [item.title, item.short, item.text, item.category].some((text) => text.toLowerCase().includes(term)),
  )

  return (
    <section className={`wrap campaign-directory ${controls.directory}`} aria-label="Campaign directory">
      <h2 className="sr-only">Browse campaigns</h2>
      <div className={`directory-controls ${controls.toolbar}`}>
        <div className="campaign-filters" role="group" aria-label="Filter campaigns by category">
          <LayoutGroup id={id}>
            {groups.map((group) => (
              <button
                key={group}
                type="button"
                aria-pressed={active === group}
                onClick={() => setActive(group)}
              >
                {active === group && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="active-category"
                    layoutDependency={active}
                    initial={false}
                    transition={
                      reduceMotion || pause
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 440, damping: 38 }
                    }
                  />
                )}
                {group}
              </button>
            ))}
          </LayoutGroup>
        </div>
        <label className={`campaign-query ${controls.search}`}>
          <Search size={18} aria-hidden="true" />
          <input
            ref={input}
            type="search"
            aria-label="Search campaigns"
            placeholder="Search campaigns"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <p className="sr-only" role="status">
        {entries.length} {entries.length === 1 ? 'campaign' : 'campaigns'} found
      </p>
      {entries.length > 0 ? (
        <CampaignList entries={entries} />
      ) : (
        <div className={`campaign-empty ${controls.result}`}>
          <h3>No matching campaigns</h3>
          <p>Try a different search or category.</p>
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setActive('All')
              setQuery('')
              input.current?.focus()
            }}
          >
            Clear filters and search
          </button>
        </div>
      )}
      <CampaignNotice brand={brandName(site)} />
    </section>
  )
}
