import 'server-only'
import { inbox, leadTypes } from '@/database/inbox.mjs'
import { signedIn } from './admin-auth'

const reply = (body: object, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie' },
})

export async function readLeads(request: Request) {
  try {
    if (!await signedIn()) return reply({ error: 'Please sign in again.' }, 401)
    const site = request.headers.get('sec-fetch-site')
    if (site && site !== 'same-origin' && site !== 'none')
      return reply({ error: 'Use the admin page on this website.' }, 403)

    const params = new URL(request.url).searchParams
    const type = params.get('type') ?? ''
    const page = params.get('page') ?? '1'
    // Keep names, email addresses and other search terms out of request URLs.
    let search: string
    try {
      search = decodeURIComponent(request.headers.get('x-lead-search') ?? '').trim()
    } catch {
      return reply({ error: 'Invalid search.' }, 400)
    }
    if (search.length > 120 || /[\x00-\x1f\x7f]/.test(search) ||
        (type && !leadTypes.includes(type)) || !/^[1-9]\d{0,5}$/.test(page))
      return reply({ error: 'Check your search and filters.' }, 400)

    const db = await inbox()
    return reply(await db.listLeads(search, type, Number(page)))
  } catch {
    return reply({ error: 'The inbox is temporarily unavailable. Please try again.' }, 503)
  }
}
