import Link from 'next/link'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import type { Preview } from '@/shared/blog'
import { Cover } from './Cover'
import Directory from './Directory'
import styles from './blog.module.css'

export default function BlogPage({ articles, name }: { articles: Preview[]; name: string }) {
  const [feature] = articles
  if (!feature) return (
    <section className="wrap pt-52 pb-36">
      <h1>{name} Blog<span className="ink">.</span></h1>
      <p className="lead mt-5">There are no published articles yet. Check back soon for new guides.</p>
      <div className="actions">
        <Link className="action" href="/">Return home <ArrowUpRight size={19} /></Link>
      </div>
    </section>
  )
  const split = feature.title.lastIndexOf(' ')
  return (
    <>
      <section className={styles.hero} aria-labelledby="featured-title">
        <div className={`wrap ${styles.feature}`}>
          <div className={styles.featureCopy}>
            <div className={styles.masthead}>
              <h1 className="eyebrow">{name} Blog</h1>
              <span>Featured article</span>
            </div>
            <h2 id="featured-title">
              {split > 0 && feature.title.slice(0, split + 1)}
              <span className="ink">{feature.title.slice(split + 1)}{!/[.!?…]$/.test(feature.title) && '.'}</span>
            </h2>
            <p className="lead">{feature.summary}</p>
            <div className="actions">
              <Link className="action" href={'/blog/' + feature.slug}>
                <span>Read article</span> <ArrowUpRight size={19} />
              </Link>
              <span className={styles.time}><Clock3 size={16} />{feature.minutes} min read</span>
            </div>
          </div>
          <Link href={'/blog/' + feature.slug} tabIndex={-1} aria-hidden="true" className={styles.scene} data-tilt>
            <Cover slug={feature.slug} cover={feature.cover} priority />
          </Link>
        </div>
      </section>
      {articles.length > 1 && <Directory articles={articles} />}
    </>
  )
}
