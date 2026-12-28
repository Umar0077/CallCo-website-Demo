'use client'

import { useEffect, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import styles from './services.module.css'

export default function ServiceIndex({ titles }: { titles: string[] }) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    let observer: IntersectionObserver
    function observe() {
      observer?.disconnect()
      // Track a narrow band below the sticky navigation, including on short screens.
      const line = Math.max(190, Math.round(innerHeight * .44))
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(Number(entry.target.id.slice('service-'.length)))
        }
      }, { rootMargin: `-${line}px 0px -${Math.max(0, innerHeight - line - 2)}px` })
      document.querySelectorAll('.service-list article').forEach(article => observer.observe(article))
    }
    observe()
    window.addEventListener('resize', observe)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', observe)
    }
  }, [titles])

  return (
    <nav className={styles.index} aria-label="On this page">
      {titles.map((title, index) => (
        <a key={title} href={'#service-' + index} aria-current={current === index ? 'location' : undefined}>
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          {title}
          <ArrowDown aria-hidden="true" size={17} />
        </a>
      ))}
    </nav>
  )
}
