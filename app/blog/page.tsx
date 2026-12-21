import Link from 'next/link'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { posts, preview } from '@/lib/blog'
import { meta } from '@/lib/seo'
import { Cover } from './Cover'
import Directory from './Directory'
import styles from './blog.module.css'

export const metadata = meta(
  '/blog',
  'Blog | Customer care, campaign planning and careers',
  'Read practical CallCo guides to better customer conversations, planning a calling campaign and preparing for your first customer service role.',
)

export default function Blog() {
  const articles = posts.map(preview)
  const [feature] = articles
  const split = feature.title.lastIndexOf(' ')
  return (
    <>
      <section className={styles.hero} aria-labelledby="featured-title">
        <div className={`wrap ${styles.feature}`}>
          <div className={styles.featureCopy}>
            <div className={styles.masthead}>
              <h1 className="eyebrow">CallCo Blog</h1>
              <span>Featured article</span>
            </div>
            <h2 id="featured-title">
              {feature.title.slice(0, split)}{' '}
              <span className="ink">{feature.title.slice(split + 1)}.</span>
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
            <Cover slug={feature.slug} priority />
          </Link>
        </div>
      </section>
      <Directory articles={articles} />
    </>
  )
}
