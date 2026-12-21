'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Link2 } from 'lucide-react'
import s from './article.module.css'

export function ReadingTools({ headings }: { headings: string[] }) {
  const [active, setActive] = useState(-1)
  const [expanded, setExpanded] = useState(false)
  const [link, setLink] = useState('')
  const progress = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const story = document.getElementById('story')!
    const headings = story.querySelectorAll('h2')
    let offsets: number[] = []
    let start = 0, length = 1, frame = 0, current = -1
    function update() {
      frame = 0
      const line = window.scrollY + Math.max(135, innerHeight * .29)
      const index = offsets.filter(y => y <= line).length - 1
      if (index !== current) {
        current = index
        setActive(index)
      }
      const fraction = Math.min(1, Math.max(0, (line - start) / length))
      if (progress.current) progress.current.style.transform = 'scaleX(' + fraction + ')'
    }
    function measure() {
      start = story.getBoundingClientRect().top + scrollY
      length = Math.max(1, story.offsetHeight - innerHeight * .53)
      offsets = Array.from(headings, h => h.getBoundingClientRect().top + scrollY)
      schedule()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(story)
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    if (link !== 'copied') return
    const timer = setTimeout(() => setLink(''), 2200)
    return () => clearTimeout(timer)
  }, [link])

  async function copy() {
    const url = location.origin + location.pathname
    try {
      await navigator.clipboard.writeText(url)
      setLink('copied')
    } catch {
      setLink(url)
    }
  }

  return (
    <aside className={s.tools}>
      <nav aria-label="In this article">
        <p>In this article</p>
        <button type="button" className={s.toggle} aria-expanded={expanded}
          aria-controls="story-links" onClick={() => setExpanded(!expanded)}>
          In this article <ChevronDown size={18} />
        </button>
        <div className={s.progress} aria-hidden><span ref={progress} /></div>
        <div id="story-links" className={s.links}>
          {headings.map((heading, i) => (
            <a key={heading} href={'#section-' + (i + 1)}
              aria-current={i === active ? 'location' : undefined}>{heading}</a>
          ))}
        </div>
      </nav>
      <button className={s.copy} type="button" onClick={copy} aria-live="polite">
        {link === 'copied' ? <><Check size={17} />Link copied</> : <><Link2 size={17} />Copy link</>}
      </button>
      {link && link !== 'copied' && (
        <input aria-label="Article URL" readOnly value={link} onFocus={event => event.target.select()} />
      )}
    </aside>
  )
}
