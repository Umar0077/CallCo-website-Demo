import Link from 'next/link'
import { connection } from 'next/server'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { preview } from '@/lib/blog'
import { getPublishedPosts, getSite } from '@/lib/cms'
import { brandName } from '@/lib/content'
import { meta } from '@/lib/seo'
import { Cover } from './Cover'
import Directory from './Directory'
import styles from './blog.module.css'

export async function generateMetadata() {
  await connection()
  const site = await getSite()
  return meta(
    '/blog',
    'Blog | Customer care, campaign planning and careers',
    `Read practical ${brandName(site)} guides to better customer conversations, planning a calling campaign and preparing for your first customer service role.`,
  )
}

export default async function Blog() {
  await connection()
  const [posts, site] = await Promise.all([getPublishedPosts(), getSite()])
  const articles = posts.map(preview)
  const name = brandName(site)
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
