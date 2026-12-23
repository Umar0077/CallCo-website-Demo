'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { Search } from 'lucide-react'
import { CampaignList, campaignId, campaignName, type Campaign } from './CampaignList'
import { TextLink } from './ui'
import controls from './DirectoryControls.module.css'
import styles from './CampaignRows.module.css'

function observePause(listener: () => void) {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, { attributeFilter: ['data-paused'] })
  return () => observer.disconnect()
}

function matches(item: Campaign, query: string) {
  const term = query.trim().toLowerCase()
  return [campaignName(item), item.short, item.text, item.category].some(text => text.toLowerCase().includes(term))
}

export function CampaignDirectory({ campaigns }: { campaigns: Campaign[] }) {
  const [{ active, query }, setFilters] = useState({ active: 'All', query: '' })
  const [target, setTarget] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const pause = useSyncExternalStore(
    observePause,
    () => document.documentElement.hasAttribute('data-paused'),
    () => false,
  )
  const reduceMotion = useReducedMotion()
  const id = useId()
  const groups = ['All', ...new Set(campaigns.map((item) => item.category))]
  const entries = campaigns.filter(
    item => (active === 'All' || active === item.category) && matches(item, query),
  )

  // Keep search text local to this browser history entry, outside the URL and analytics.
  function changeFilters(category: string, text: string) {
    const next = { active: category, query: text }
    const item = campaigns.find(entry => campaignId(entry) === location.hash.slice(1))
    const hidden = item && ((category !== 'All' && category !== item.category) || !matches(item, text))
    history.replaceState(
      { ...history.state, campaignFilters: next },
      '',
      hidden ? location.pathname + location.search : location.href,
    )
    setFilters(next)
  }

  useEffect(() => {
    const saved = history.state?.campaignFilters
    if (typeof saved?.query === 'string' && (saved.active === 'All' || campaigns.some(item => item.category === saved.active))) {
      setFilters({ active: saved.active, query: saved.query })
    }
    function followAnchor() {
      const item = campaigns.find(entry => campaignId(entry) === location.hash.slice(1))
      if (!item) return
      setFilters(previous => ({
        active: previous.active === item.category ? previous.active : 'All',
        query: matches(item, previous.query) ? previous.query : '',
      }))
      setTarget(campaignId(item))
    }
    followAnchor()
    window.addEventListener('hashchange', followAnchor)
    return () => window.removeEventListener('hashchange', followAnchor)
  }, [campaigns])

  // Wait until an item hidden by a previous filter has been rendered again.
  useLayoutEffect(() => {
    if (!target) return
    const article = document.getElementById(target)
    const details = article?.querySelector('details')
    if (details) details.open = true
    article?.focus({ preventScroll: true })
    article?.scrollIntoView({ behavior: 'instant', block: 'start' })
    setTarget('')
  }, [target])

  return (
    <section className={`wrap campaign-directory ${controls.directory} ${styles.catalogue}`} aria-label="Campaign directory">
      <h2 className="sr-only">Browse campaigns</h2>
      <div className={`directory-controls ${controls.toolbar} ${styles.toolbar}`}>
        <div className="campaign-filters" role="group" aria-label="Filter campaigns by category">
          <LayoutGroup id={id}>
            {groups.map((group) => (
              <button
                key={group}
                type="button"
                aria-pressed={active === group}
                onClick={() => changeFilters(group, query)}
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
                        : { duration: .24, ease: 'easeOut' }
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
            onChange={(event) => changeFilters(active, event.target.value)}
          />
        </label>
      </div>
      <div className={styles.count}>
        <p role="status">
          {entries.length} {entries.length === 1 ? 'campaign' : 'campaigns'} found
        </p>
        {(active !== 'All' || query) && (
          <button
            type="button"
            onClick={() => {
              changeFilters('All', '')
              input.current?.focus()
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {entries.length > 0 ? (
        <CampaignList entries={entries} />
      ) : (
        <div className={`campaign-empty ${controls.result}`}>
          <h3>No matching campaigns</h3>
          <p>Try a different search or category.</p>
          <TextLink href="/contact">Ask about another campaign</TextLink>
        </div>
      )}
    </section>
  )
}
