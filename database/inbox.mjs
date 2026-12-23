// Server and private operator CLI only.
import { createHash } from 'node:crypto'
import { openInbox } from './connection.mjs'

const retention = 90 * 24 * 60 * 60 * 1000
const windowSize = 10 * 60 * 1000
export const leadTypes = ['Business services', 'Campaigns', 'General inquiry']
const pageSize = 10

async function createInbox() {
  const { query, close, postgres } = await openInbox()

  return {
    close,
    async purge() {
      const now = Date.now()
      await query('DELETE FROM callco_limits WHERE expires <= ?', [now])
      await query('DELETE FROM callco_submissions WHERE received <= ?', [now - retention])
    },
    async throttle(key, limit) {
      const expires = (Math.floor(Date.now() / windowSize) + 1) * windowSize
      const bucket = createHash('sha256')
        .update(expires + ':' + key)
        .digest('hex')
      const [row] = await query(
        `INSERT INTO callco_limits (bucket, expires, attempts)
        VALUES (?, ?, 1) ON CONFLICT(bucket) DO UPDATE SET attempts = callco_limits.attempts + 1
        RETURNING attempts`,
        [bucket, expires],
      )
      return row.attempts > limit ? Math.max(1, Math.ceil((expires - Date.now()) / 1000)) : 0
    },
    async save(id, kind, fields, resume) {
      const payload = JSON.stringify(fields)
      const fingerprint = createHash('sha256')
        .update(kind)
        .update(payload)
        .update(resume ?? '')
        .digest('hex')
      const [row] = await query(
        `INSERT INTO callco_submissions (id, kind, received, payload, resume, fingerprint)
        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING RETURNING id`,
        [id, kind, Date.now(), payload, resume, fingerprint],
      )
      // Only the winner of this atomic insert may trigger a contact notification.
      if (row) return { created: true }
      const [existing] = await query('SELECT fingerprint FROM callco_submissions WHERE id = ?', [id])
      return existing?.fingerprint === fingerprint ? { created: false } : null
    },
    list: (offset = 0) =>
      query(
        'SELECT id, kind, received FROM callco_submissions ORDER BY received DESC, id LIMIT 100 OFFSET ?',
        [offset],
      ),
    async listLeads(search = '', type = '', page = 1) {
      // Restrict both counts and results at the source, even between scheduled purges.
      // Both engines support ->> for JSON objects. PostgreSQL needs an explicit cast.
      const contacts = `WITH contacts AS (
        SELECT id, received, ${postgres ? 'CAST(payload AS jsonb)' : 'payload'} AS data
        FROM callco_submissions WHERE kind = 'contact' AND resume IS NULL AND received > ?
      ), leads AS (
        SELECT id, received, data ->> 'inquiryType' AS inquiry,
          data ->> 'name' AS name, data ->> 'company' AS company, data ->> 'email' AS email,
          data ->> 'phone' AS phone, data ->> 'message' AS message,
          data ->> 'utm_source' AS utm_source, data ->> 'utm_medium' AS utm_medium,
          data ->> 'utm_campaign' AS utm_campaign
        FROM contacts
      )`
      const filter = `WHERE inquiry IN (?, ?, ?) ${search ? `AND lower(
        name || ' ' || coalesce(company, '') || ' ' || email || ' ' || phone || ' ' || message ||
        ' ' || coalesce(utm_source, '') || ' ' || coalesce(utm_medium, '') || ' ' || coalesce(utm_campaign, '')
      ) LIKE lower(?) ESCAPE '!'` : ''}`
      const values = [Date.now() - retention, ...leadTypes]
      if (search) values.push('%' + search.replace(/[!%_]/g, '!$&') + '%')

      const groups = await query(`${contacts}
        SELECT inquiry, count(*) AS amount FROM leads ${filter} GROUP BY inquiry`, values)
      const counts = Object.fromEntries(leadTypes.map(label => [label, 0]))
      for (const group of groups) counts[group.inquiry] = Number(group.amount)
      const total = type ? counts[type] : Object.values(counts).reduce((sum, count) => sum + count, 0)
      const pages = Math.max(1, Math.ceil(total / pageSize))
      const current = Math.min(page, pages)
      if (type) values.push(type)
      const rows = total ? await query(`${contacts}
        SELECT * FROM leads ${filter} ${type ? 'AND inquiry = ?' : ''}
        ORDER BY received DESC, id LIMIT ? OFFSET ?`,
        [...values, pageSize, (current - 1) * pageSize],
      ) : []
      return {
        items: rows.map(row => ({ ...row, received: Number(row.received) })),
        counts, total, page: current, pages,
      }
    },
    async show(id) {
      const [row] = await query('SELECT id, kind, received, payload FROM callco_submissions WHERE id = ?', [
        id,
      ])
      return row && { id, kind: row.kind, received: row.received, fields: JSON.parse(row.payload) }
    },
    async resume(id) {
      const [row] = await query('SELECT resume FROM callco_submissions WHERE id = ?', [id])
      return row?.resume
    },
    async remove(id) {
      const rows = await query('DELETE FROM callco_submissions WHERE id = ? RETURNING id', [id])
      return rows.length === 1
    },
  }
}

let connection
export function inbox() {
  // A failed initial connection should leave subsequent requests free to reconnect.
  connection ??= createInbox().catch((error) => {
    connection = undefined
    throw error
  })
  return connection
}
