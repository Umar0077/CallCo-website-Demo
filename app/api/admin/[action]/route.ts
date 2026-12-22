import { createHash } from 'node:crypto'
import { z } from 'zod'
import { authenticate, signedIn, signOut } from '@/lib/admin-auth'
import { adminDB } from '@/lib/admin-store.mjs'
import { articleSchema } from '@/lib/post-schema'
import { blogDocument, knownImage, saveDocument } from '@/lib/cms'
import { validate } from '@/scripts/content-schema.mjs'
import type { Site } from '@/lib/content'

const reply = (data: object, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
const fail = (error: string, status = 400) => reply({ error }, status)
const conflict = () => fail('Someone saved changes in another tab. Copy your edits and refresh before saving again.', 409)
const password = z.string().min(1).max(256)
const login = z.strictObject({ username: z.string().max(100), password })
const change = z.strictObject({ password, replacement: password.min(15) })
const revision = z.number().int().nonnegative()
const articleEvent = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('save'), revision, article: articleSchema, originalSlug: z.string().optional() }),
  z.strictObject({ type: z.literal('delete'), revision, slug: z.string() }),
])

function sameOrigin(request: Request) {
  const source = request.headers.get('origin')
  const fetchSite = request.headers.get('sec-fetch-site')
  if (!source || (fetchSite && fetchSite !== 'same-origin')) return false
  if (process.env.SITE_URL) return source === new URL(process.env.SITE_URL).origin
  return process.env.NODE_ENV !== 'production' &&
    source === new URL(request.url).protocol + '//' + request.headers.get('host')
}

async function readBody(request: Request, max: number) {
  const reader = request.body?.getReader()
  if (!reader || Number(request.headers.get('content-length')) > max) return null
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) return Buffer.concat(chunks)
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
}

async function upload(bytes: Buffer) {
  const { default: sharp } = await import('sharp')
  let image: Buffer
  try {
    const source = sharp(bytes, { limitInputPixels: 24_000_000, failOn: 'error' })
    const info = await source.metadata()
    if (!['jpeg', 'png', 'webp', 'heif'].includes(info.format) || (info.pages || 1) > 1)
      return fail('Choose a still JPEG, PNG, WebP or AVIF image.')
    image = await source.rotate().resize({ width: 2200, height: 2200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 }).toBuffer()
  } catch {
    return fail('Choose a valid still image up to 24 megapixels.')
  }
  const path = '/media/' + createHash('sha256').update(image).digest('hex') + '.webp'
  if (!await signedIn()) return fail('Please sign in again.', 401)
  const db = (await adminDB())!
  await db.query('INSERT INTO images(path,data) VALUES (?,?) ON CONFLICT(path) DO NOTHING', [path, image])
  return reply({ path })
}

async function saveSite(data: unknown) {
  const parsed = z.strictObject({ revision, site: z.record(z.string(), z.unknown()) }).safeParse(data)
  if (!parsed.success) return fail('Check your website settings.')
  const site = parsed.data.site as Site
  const issue = validate(site)
  if (issue) return fail(issue.message, 422)
  const images = await Promise.all(site.gallery.map(item => knownImage(item.src)))
  if (!images.every(Boolean)) return fail('One of the selected images is missing.')
  if (!await saveDocument('site', parsed.data.revision, site)) return conflict()
  return reply({ value: site, revision: parsed.data.revision + 1 })
}

async function editBlog(data: unknown) {
  const parsed = articleEvent.safeParse(data)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return fail([issue.path.slice(1).join(' '), issue.message].filter(Boolean).join(' • '), 422)
  }
  const event = parsed.data
  const { value, revision } = await blogDocument()
  if (revision !== event.revision) return conflict()
  const slug = event.type === 'save' ? event.originalSlug : event.slug
  const remaining = value.filter(article => article.slug !== slug)
  if (slug !== undefined && remaining.length === value.length) return conflict()
  if (event.type === 'save') {
    const article = event.article
    if (remaining.some(item => item.slug === article.slug)) return fail('Another article already uses that URL.', 409)
    if (article.cover && !await knownImage(article.cover)) return fail('Choose an available cover image.')
    remaining.unshift({ ...article, updatedAt: Date.now() })
  }
  if (!await saveDocument('articles', revision, remaining)) return conflict()
  return reply({ value: remaining, revision: revision + 1 })
}

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  try {
    if (!sameOrigin(request)) return fail('Use the admin page on this website.', 403)
    const { action } = await params
    const type = request.headers.get('content-type')?.split(';')[0].trim()
    if (action !== 'login' && !await signedIn()) return fail('Your session ended. Please sign in again.', 401)
    if (action === 'upload') {
      if (type !== 'application/octet-stream') return fail('Expected image data.', 415)
      const bytes = await readBody(request, 5 * 1024 * 1024)
      return bytes ? await upload(bytes) : fail('Choose a file under 5 MB.', 413)
    }
    if (type !== 'application/json') return fail('Expected JSON.', 415)
    const bytes = await readBody(request, ['site', 'blog'].includes(action) ? 1024 * 1024 : 4096)
    if (!bytes) return fail('The request is too large.', 413)
    let data: unknown
    try { data = JSON.parse(bytes.toString('utf8')) } catch { return fail('Invalid request.') }
    if (action !== 'login' && !await signedIn()) return fail('Please sign in again.', 401)
    switch (action) {
      case 'login':
      case 'password': {
        const result = (action === 'login' ? login : change).safeParse(data)
        if (!result.success) return fail(action === 'login' ? 'Enter your username and password.' : 'Use 15 to 256 characters for your new password.')
        const fields = result.data
        if ('replacement' in fields && fields.replacement === fields.password) return fail('Choose a different password.')
        const status = await authenticate('username' in fields ? fields.username : 'admin',
          fields.password, 'replacement' in fields ? fields.replacement : undefined)
        if (status === 'limited') return fail('Too many attempts. Try again in five minutes.', 429)
        if (status === 'invalid') return fail('Check your username and password.', 401)
        if (status === 'disabled') return fail('Administrator sign-in has not been configured.', 503)
        return reply({ ok: true })
      }
      case 'logout':
        await signOut()
        return reply({ ok: true })
      case 'blog': return await editBlog(data)
      case 'site': return await saveSite(data)
      default: return fail('Unknown action.', 404)
    }
  } catch {
    return fail('This action is unavailable right now. Please try again shortly.', 503)
  }
}
