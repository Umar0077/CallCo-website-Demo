import 'server-only'
import { getSite, getPublishedPosts } from './cms'
import { signedIn } from './admin-auth'
import { readImage } from '@/database/content.mjs'

export async function mediaResponse(name: string) {
  const path = '/media/' + name
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  if (!/^[a-f0-9]{64}\.webp$/.test(name)) return missing()
  const live = (await getSite()).gallery.some(item => item.src === path) ||
    (await getPublishedPosts()).some(article => article.cover === path)
  if (!live && !await signedIn()) return missing()
  const bytes = await readImage(path)
  if (!bytes) return missing()
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': live ? 'public, max-age=3600' : 'private, no-store' },
  })
}
