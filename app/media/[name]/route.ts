import { getSite, getPublishedPosts } from '@/lib/cms'
import { signedIn } from '@/lib/admin-auth'
import { adminDB } from '@/lib/admin-store.mjs'

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  const path = '/media/' + name
  const missing = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  if (!/^[a-f0-9]{64}\.webp$/.test(name)) return missing()
  const live = (await getSite()).gallery.some(item => item.src === path) ||
    (await getPublishedPosts()).some(article => article.cover === path)
  if (!live && !await signedIn()) return missing()
  const db = await adminDB(false)
  if (!db) return missing()
  const [row] = await db.query('SELECT data FROM images WHERE path=?', [path])
  if (!(row?.data instanceof Uint8Array)) return missing()
  return new Response(new Uint8Array(row.data), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': live ? 'public, max-age=3600' : 'private, no-store' },
  })
}
