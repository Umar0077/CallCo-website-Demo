// Server and private operator CLI only.
import { createHash } from 'node:crypto'
import { openDatabase } from './database.mjs'
export { requirePrivatePath } from './database.mjs'

const retention = 90 * 24 * 60 * 60 * 1000
const windowSize = 10 * 60 * 1000

export async function initInbox({ query }) {
  await query(`CREATE TABLE IF NOT EXISTS callco_submissions (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, received BIGINT NOT NULL,
    payload TEXT NOT NULL, resume BYTEA, fingerprint TEXT NOT NULL
  )`)
  await query('CREATE INDEX IF NOT EXISTS callco_received ON callco_submissions(received)')
  await query(`CREATE TABLE IF NOT EXISTS callco_limits (
    bucket TEXT PRIMARY KEY, expires BIGINT NOT NULL, attempts INTEGER NOT NULL
  )`)
  await query('CREATE INDEX IF NOT EXISTS callco_expiry ON callco_limits(expires)')
}

async function createInbox() {
  const db = await openDatabase('inbox.sqlite')
  const { query, close } = db
  if (!db.postgres) {
    try { await initInbox(db) } catch (error) {
      await close()
      throw error
    }
  }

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
      if (row) return true
      const [existing] = await query('SELECT fingerprint FROM callco_submissions WHERE id = ?', [id])
      return existing?.fingerprint === fingerprint
    },
    list: (offset = 0) =>
      query(
        'SELECT id, kind, received FROM callco_submissions ORDER BY received DESC, id LIMIT 100 OFFSET ?',
        [offset],
      ),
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
