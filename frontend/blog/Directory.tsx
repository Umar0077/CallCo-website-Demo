'use client'

import { useState } from 'react'
import { Search, SearchX, X } from 'lucide-react'
import type { Preview } from '@/shared/blog'
import { Cards } from './Cards'
import styles from './blog.module.css'

export default function Directory({ articles }: { articles: Preview[] }) {
  const [topic, setTopic] = useState('All')
  const [query, setQuery] = useState('')
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const topics = ['All', ...new Set(articles.map(a => a.category))]
  const browsing = topic === 'All' && !terms.length
  // The lead story is already on screen, but is searchable alongside every other guide.
  const visible = browsing ? articles.slice(1) : articles.filter(article => {
    if (topic !== 'All' && topic !== article.category) return false
    const text = [article.title, article.summary, article.category].join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })

  return (
    <section className={`wrap ${styles.directory}`} aria-label="Article library">
      <div className={styles.toolbar}>
        <h2>{terms.length ? 'Search results' : 'Explore articles'}<span className="ink">.</span></h2>
        <div className={styles.topics} role="group" aria-label="Filter articles by topic">
          {topics.map(name => (
            <button key={name} type="button" aria-pressed={topic === name}
              onClick={() => setTopic(name)}>{name}</button>
          ))}
        </div>
        <div className={styles.search}>
          <Search size={18} aria-hidden />
          <input type="search" placeholder="Search articles" aria-label="Search articles"
            value={query} onChange={event => setQuery(event.target.value)} />
          {query && <button type="button" aria-label="Clear search" onClick={event => {
            event.currentTarget.parentElement?.querySelector('input')?.focus()
            setQuery('')
          }}><X size={17} /></button>}
        </div>
      </div>
      <span role="status" className="sr-only">{visible.length} {visible.length === 1 ? 'article' : 'articles'} in the list</span>
      {visible.length ? <Cards articles={visible} key={topic} /> : (
        <div className={styles.empty}>
          <SearchX size={36} aria-hidden />
          <h3>No matching articles</h3>
          <p>Try another word or browse all topics.</p>
          <button className="text-link" type="button" onClick={() => {
            setTopic('All')
            setQuery('')
          }}>Clear filters</button>
        </div>
      )}
    </section>
  )
}
