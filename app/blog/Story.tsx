import type { Post } from '@/lib/blog'
import s from './[slug]/article.module.css'

export function Story({ post, preview = false }: { post: Post; preview?: boolean }) {
  return (
    <div className={s.body} id={preview ? undefined : 'story'}>
      <p className={s.intro}>{post.intro}</p>
      {post.sections.map(({heading, paragraphs, example, steps}, i) => (
        <section key={i} data-reveal={preview ? undefined : true}>
          <h2 id={preview ? undefined : 'section-' + (i + 1)}>{heading}</h2>
          {paragraphs.map((p, j) => <p key={j}>{p}</p>)}
          {!!steps?.length && <ul>{steps.map((step, j) => <li key={j}>{step}</li>)}</ul>}
          {example && <blockquote data-reveal={preview ? undefined : true}>“{example}”</blockquote>}
        </section>
      ))}
    </div>
  )
}
