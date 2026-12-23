import Link from 'next/link'
import { ArrowUpRight, Clock3, Headphones, NotebookPen, MessagesSquare } from 'lucide-react'
import type { Preview } from '@/shared/blog'
import { Label, TextLink } from '@/frontend/components/ui'
import { Cover } from './Cover'
import Directory from './Directory'
import styles from './blog.module.css'

const paths = [
  {
    Icon: Headphones,
    title: 'I’m preparing for an interview',
    summary: 'Practise a short customer call, then turn a real experience into a story you can tell a recruiter.',
    guides: [
      ['first-mock-call', 'Try a mock call'],
      ['customer-service-interview', 'Prepare your example'],
    ],
  },
  {
    Icon: NotebookPen,
    title: 'I’m planning a campaign',
    summary: 'Write down what a successful callback should accomplish. After a small trial, review where callers needed clarification.',
    guides: [
      ['campaign-brief', 'Write the brief'],
      ['pilot-review', 'Review a pilot'],
    ],
  },
  {
    Icon: MessagesSquare,
    title: 'I’m coaching a team',
    summary: 'Listen for the word that changes the conversation, pass on the important details and end with a clear plan.',
    guides: [
      ['listening-on-a-call', 'Listen for context'],
      ['better-call-handovers', 'Improve handovers'],
      ['closing-a-call', 'Close the call'],
    ],
  },
] as const

function ReadingPaths({ articles }: { articles: Preview[] }) {
  const published = new Set(articles.map(({ slug }) => slug))
  const available = paths.map(path => ({
    ...path,
    guides: path.guides.filter(([slug]) => published.has(slug)),
  })).filter(path => path.guides.length > 0)
  if (!available.length) return null
  return (
    <section className={`wrap ${styles.paths}`} aria-labelledby="reading-paths">
      <h2 id="reading-paths">Start here</h2>
      <ul className="grid12">
        {available.map(({ Icon, title, summary, guides }) => (
          <li key={title}>
            <Icon size={26} strokeWidth={1.5} aria-hidden="true" />
            <h3>{title}</h3>
            <p>{summary}</p>
            <div>
              {guides.map(([slug, label]) => (
                <TextLink key={slug} href={'/blog/' + slug}>{label}</TextLink>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function BlogPage({ articles, name }: { articles: Preview[]; name: string }) {
  const [feature] = articles
  const split = feature?.title.lastIndexOf(' ') ?? -1
  return (
    <>
      <header className={`wrap grid12 ${styles.intro}`}>
        <div>
          <Label>{name} guides</Label>
          <h1>Practical advice for <span className="ink">both sides</span> of a call</h1>
        </div>
        <p className="lead">
          Preparing for a first interview, writing a callback brief or helping a colleague handle a
          difficult question? Choose a guide and try one small change on your next call.
        </p>
      </header>
      <ReadingPaths articles={articles} />
      {feature ? <section className={styles.hero} aria-labelledby="featured-title">
        <div className={`wrap ${styles.feature}`}>
          <div className={styles.featureCopy}>
            <Label>Featured article</Label>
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
            <Cover slug={feature.slug} cover={feature.cover} />
          </Link>
        </div>
      </section> : (
        <div className="wrap pb-36">
          <p className="lead">There are no published articles yet. Check back soon for new guides.</p>
          <TextLink href="/">Return home</TextLink>
        </div>
      )}
      {articles.length > 1 && <Directory articles={articles} />}
    </>
  )
}
