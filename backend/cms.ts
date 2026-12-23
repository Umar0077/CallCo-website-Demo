import 'server-only'
import { cache } from 'react'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { posts, site } from '@/content/defaults'
import { refreshCopy } from '@/content/refresh-copy'
import { activeJobs, type Site } from '@/shared/content'
import type { Article, Post } from '@/shared/blog'
import { hasImage, readDocument, writeDocument } from '@/database/content.mjs'

type DocumentName = 'site' | 'articles'
async function read<T>(name: DocumentName, initial: T): Promise<{ revision: number; value: T }> {
  const row = await readDocument(name)
  return row ? { revision: row.revision, value: JSON.parse(row.body) }
    : { revision: 0, value: initial }
}

export const siteDocument = cache(async () => {
  const doc = await read<Site>('site', site)
  return doc.revision ? { ...doc, value: refreshCopy(doc.value) } : doc
})

export const blogDocument = cache(() =>
  read<Article[]>('articles', posts.map(post => ({ ...post, published: true }))))

// An atomic revision check prevents an old tab from silently overwriting newer content.
export function saveDocument(name: DocumentName, revision: number, value: Site | Article[]) {
  return writeDocument(name, revision, JSON.stringify(value))
}

export const getSite = cache(async (): Promise<Site> => {
  const { value } = await siteDocument()
  return { ...value, jobs: activeJobs(value) }
})

export const getPublishedPosts = cache(async (): Promise<Post[]> =>
  (await blogDocument()).value.filter(article => article.published)
    .map(({ published, ...post }) => post))

export async function knownImage(path: string) {
  if (/^\/images\/[a-z0-9_-]+\.(?:webp|avif|png|jpe?g)$/i.test(path))
    return existsSync(join(process.cwd(), 'public', path))
  if (!/^\/media\/[a-f0-9]{64}\.webp$/.test(path)) return false
  return hasImage(path)
}
