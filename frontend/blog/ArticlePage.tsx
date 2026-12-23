import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { preview, type Post } from '@/shared/blog'
import { Action } from '@/frontend/components/ui'
import { Cover } from './Cover'
import { Cards } from './Cards'
import { Story } from './Story'
import { ReadingTools } from './ReadingTools'
import blog from './blog.module.css'
import s from './article.module.css'

const nextSteps = {
  Careers: { href: '/careers#roles', label: 'Explore roles' },
  Campaigns: { href: '/contact#inquiry', label: 'Send a campaign brief' },
  'Customer care': { href: '/services#service-0', label: 'Explore customer engagement' },
}

export default function ArticlePage({ post, posts, publisher }: { post: Post; posts: Post[]; publisher: string }) {
  const { slug, title, category, sections } = post
  const next = nextSteps[category]
  const modified = post.updatedAt ? new Date(post.updatedAt) : undefined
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
              <p className={s.credit}>
                Published by <Link href="/about">{publisher}</Link>
                {modified && (
                  <time dateTime={modified.toISOString()}>
                    Updated {modified.toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi',
                    })}
                  </time>
                )}
              </p>
            </div>
            <div className={s.cover} data-tilt><Cover slug={slug} cover={post.cover} priority /></div>
          </div>
        </header>
        <div className={`wrap ${s.layout}`}>
          <ReadingTools headings={sections.map(part => part.heading)} />
          <div>
            <Story post={post} />
            <div className="actions">
              <Action href={next.href}>{next.label}</Action>
            </div>
          </div>
        </div>
      </article>
      {related.length > 0 && <section className={`wrap ${blog.directory} ${s.related}`} aria-label="Related articles">
        <div className={blog.more}><h2>Keep reading<span className="ink">.</span></h2></div>
        <Cards articles={related.map(preview)} />
      </section>}
    </>
  )
}
