import 'server-only'
import { cache } from 'react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { activeJobs, site, type Site } from './content'
import { posts, type Article, type Post } from './blog'
import { adminDB } from './admin-store.mjs'

type DocumentName = 'site' | 'articles'
async function read<T>(name: DocumentName, initial: T): Promise<{ revision: number; value: T }> {
  const db = await adminDB(false)
  const [row] = db ? await db.query('SELECT revision,body FROM documents WHERE name=?', [name]) : []
  return row ? { revision: Number(row.revision), value: JSON.parse(String(row.body)) }
    : { revision: 0, value: initial }
}

export const siteDocument = cache(() => read<Site>('site', site))

export const blogDocument = cache(() =>
  read<Article[]>('articles', posts.map(post => ({ ...post, published: true }))))

// An atomic revision check prevents an old tab from silently overwriting newer content.
export async function saveDocument(name: DocumentName, revision: number, value: Site | Article[]) {
  const db = (await adminDB())!
  const body = JSON.stringify(value)
  const rows = revision === 0
    ? await db.query('INSERT INTO documents(name,revision,body) VALUES (?,1,?) ON CONFLICT(name) DO NOTHING RETURNING revision', [name, body])
    : await db.query('UPDATE documents SET body=?, revision=revision+1 WHERE name=? AND revision=? RETURNING revision',
        [body, name, revision])
  return rows.length === 1
}

export const getSite = cache(async (): Promise<Site> => {
  const { value } = await siteDocument()
  return { ...value, jobs: activeJobs(value) }
})

export const getPublishedPosts = cache(async (): Promise<Post[]> =>
  (await blogDocument()).value.filter(article => article.published)
    .map(({ published, updatedAt, ...post }) => post))

export async function knownImage(path: string) {
  if (/^\/images\/[a-z0-9_-]+\.(?:webp|avif|png|jpe?g)$/i.test(path))
    return existsSync(join(process.cwd(), 'public', path))
  if (!/^\/media\/[a-f0-9]{64}\.webp$/.test(path)) return false
  const db = (await adminDB())!
  return (await db.query('SELECT 1 FROM images WHERE path=?', [path])).length === 1
}
