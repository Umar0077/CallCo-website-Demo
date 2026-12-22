import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { Preview } from '@/shared/blog'
import { Cover } from './Cover'
import styles from './blog.module.css'

export function Cards({ articles }: { articles: Preview[] }) {
  return (
    <ul className={styles.cards}>
      {articles.map((post, i) => (
        <li key={post.slug} data-reveal data-stagger={i % 3}>
          <Link className={styles.card} href={'/blog/' + post.slug}>
            <div className={styles.thumbnail} data-tilt>
              <Cover slug={post.slug} cover={post.cover} />
            </div>
            <div className={styles.meta}>
              <span>{post.category}</span>
              <span>{post.minutes} min read</span>
            </div>
            <div className={styles.name}>
              <h3>{post.title}</h3>
              <ArrowUpRight size={24} aria-hidden />
            </div>
            <p>{post.summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  )
}
