import 'server-only'
import { cache } from 'react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { activeJobs, site, type Site } from './content'
import { posts, type Article, type Post } from './blog'
import { adminDB } from './admin-store.mjs'

type DocumentName = 'site' | 'articles'
function read<T>(name: DocumentName, initial: T): { revision: number; value: T } {
  const row = adminDB(false)?.prepare('SELECT revision,body FROM documents WHERE name=?').get(name)
  return row ? { revision: Number(row.revision), value: JSON.parse(String(row.body)) }
    : { revision: 0, value: initial }
}

export function siteDocument() {
  return read<Site>('site', site)
}

export function blogDocument() {
  return read<Article[]>('articles', posts.map(post => ({ ...post, published: true })))
}

// An atomic revision check prevents an old tab from silently overwriting newer content.
export function saveDocument(name: DocumentName, revision: number, value: Site | Article[]) {
  const db = adminDB()!
  const body = JSON.stringify(value)
  const result = revision === 0
    ? db.prepare('INSERT OR IGNORE INTO documents VALUES (?,1,?)').run(name, body)
    : db.prepare('UPDATE documents SET body=?, revision=revision+1 WHERE name=? AND revision=?')
        .run(body, name, revision)
  return result.changes === 1
}

export const getSite = cache((): Site => {
  const { value } = siteDocument()
  return { ...value, jobs: activeJobs(value) }
})

export const getPublishedPosts = cache((): Post[] =>
  blogDocument().value.filter(article => article.published)
    .map(({ published, updatedAt, ...post }) => post))

export function knownImage(path: string) {
  if (/^\/images\/[a-z0-9_-]+\.(?:webp|avif|png|jpe?g)$/i.test(path))
    return existsSync(join(process.cwd(), 'public', path))
  return /^\/media\/[a-f0-9]{64}\.webp$/.test(path) &&
    !!adminDB()!.prepare('SELECT 1 FROM images WHERE path=?').get(path)
}
