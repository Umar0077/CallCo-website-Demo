import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { ArrowLeft } from 'lucide-react'
import { preview } from '@/lib/blog'
import { getPublishedPosts } from '@/lib/cms'
import { meta } from '@/lib/seo'
import { Cover } from '../Cover'
import { Cards } from '../Cards'
import { Story } from '../Story'
import { ReadingTools } from './ReadingTools'
import blog from '../blog.module.css'
import s from './article.module.css'

type Props = { params: Promise<{ slug: string }> }

async function getPost(params: Props['params']) {
  const { slug } = await params
  await connection()
  const posts = await getPublishedPosts()
  const post = posts.find(p => p.slug === slug) ?? notFound()
  return { post, posts }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post } = await getPost(params)
  const base = await meta('/blog/' + post.slug, post.title, post.summary)
  return {
    ...base,
    openGraph: {
      ...base.openGraph, type: 'article', section: post.category,
      ...(post.cover && { images: [post.cover] }),
    },
  }
}

export default async function Article({ params }: Props) {
  const { post, posts } = await getPost(params)
  const { slug, title, category, sections } = post
  const related = posts.filter(p => p.slug !== slug)
    .sort((a, b) => Number(b.category === category) - Number(a.category === category))
    .slice(0, 3)
  return (
    <>
      <article>
        <header className={blog.hero}>
          <div className={`wrap ${s.head}`}>
            <div>
              <Link href="/blog" className={s.back}><ArrowLeft size={17} /> All articles</Link>
              <h1>{title}</h1>
              <div className={blog.meta}>
                <span>{category}</span>
                <span>{preview(post).minutes} min read</span>
              </div>
            </div>
            <div className={s.cover} data-tilt><Cover slug={slug} cover={post.cover} priority /></div>
          </div>
        </header>
        <div className={`wrap ${s.layout}`}>
          <ReadingTools headings={sections.map(part => part.heading)} />
          <Story post={post} />
        </div>
      </article>
      {related.length > 0 && <section className={`wrap ${blog.directory} ${s.related}`} aria-label="Related articles">
        <div className={blog.more}><h2>Keep reading<span className="ink">.</span></h2></div>
        <Cards articles={related.map(preview)} />
      </section>}
    </>
  )
}
