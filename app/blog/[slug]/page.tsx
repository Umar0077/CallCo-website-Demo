import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { posts, preview } from '@/lib/blog'
import { meta } from '@/lib/seo'
import { Cover } from '../Cover'
import { Cards } from '../Cards'
import { ReadingTools } from './ReadingTools'
import blog from '../blog.module.css'
import s from './article.module.css'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }))
}

async function getPost(params: Props['params']) {
  const { slug } = await params
  return posts.find(p => p.slug === slug) ?? notFound()
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost(params)
  const base = meta('/blog/' + post.slug, post.title, post.summary)
  return {
    ...base,
    openGraph: { ...base.openGraph, type: 'article', section: post.category },
  }
}

export default async function Article({ params }: Props) {
  const post = await getPost(params)
  const { slug, title, category, sections, intro } = post
  const related = posts.filter(p => p !== post)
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
            <div className={s.cover} data-tilt><Cover slug={slug} priority /></div>
          </div>
        </header>
        <div className={`wrap ${s.layout}`}>
          <ReadingTools headings={sections.map(part => part.heading)} />
          <div className={s.body} id="story">
            <p className={s.intro}>{intro}</p>
            {sections.map(({heading, paragraphs, example, steps}, i) => (
              <section key={heading} data-reveal>
                <h2 id={'section-' + (i + 1)}>{heading}</h2>
                {paragraphs.map(p => <p key={p}>{p}</p>)}
                {steps && <ul>{steps.map(step => <li key={step}>{step}</li>)}</ul>}
                {example && <blockquote data-reveal>“{example}”</blockquote>}
              </section>
            ))}
          </div>
        </div>
      </article>
      <section className={`wrap ${blog.directory} ${s.related}`} aria-label="Related articles">
        <div className={blog.more}><h2>Keep reading<span className="ink">.</span></h2></div>
        <Cards articles={related.map(preview)} />
      </section>
    </>
  )
}
