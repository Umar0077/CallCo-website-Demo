import 'server-only'
import { cache } from 'react'
import { readDocument, writeDocument } from '@/database/content.mjs'
import { marketingSchema, type Marketing } from '@/shared/marketing'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getPublishedPosts } from './cms'

// Keep marketing edits independent of website and article revisions.
export const marketingDocument = cache(async () => {
  const row = await readDocument('marketing')
  const settings: Marketing = row
    ? marketingSchema.parse(JSON.parse(row.body))
    : marketingSchema.parse({ measurementId: '', verification: '', pages: {}, links: [] })
  return { value: settings, revision: row?.revision ?? 0 }
})

// Only otherwise missing URLs can be redirected. An existing page always wins.
export async function legacyPath(path: string): Promise<never> {
  const rule = (await marketingDocument()).value.redirects.find(item => item.from === path)
  if (!rule) notFound()
  if (rule.to.startsWith('/blog/') && !(await getPublishedPosts()).some(post => '/blog/' + post.slug === rule.to)) notFound()
  if (rule.permanent) permanentRedirect(rule.to)
  redirect(rule.to)
}

export function saveMarketing(revision: number, settings: Marketing) {
  return writeDocument('marketing', revision, JSON.stringify(settings))
}
