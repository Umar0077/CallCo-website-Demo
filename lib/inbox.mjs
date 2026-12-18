// Server and private operator CLI only. Use identical schema and bound parameters for both engines.
import { createHash } from 'node:crypto'
import { chmodSync, existsSync, lstatSync, mkdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

const retention = 90 * 24 * 60 * 60 * 1000
const windowSize = 10 * 60 * 1000

export function requirePrivatePath(path) {
  const diff = relative(realpathSync(process.cwd()), resolve(path))
  if (!isAbsolute(path) || !(isAbsolute(diff) || diff === '..' || diff.startsWith('..' + sep))) {
    throw new Error('Choose an absolute, private path outside this project.')
  }
}

async function openDatabase() {
  const url = process.env.DATABASE_URL
  if (url) {
    const { default: postgres } = await import('postgres')
    const { hostname, protocol } = new URL(url)
    if (!['postgres:', 'postgresql:'].includes(protocol)) throw new Error('Invalid database protocol.')
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
    const sql = postgres(url, {
      max: 4,
      idle_timeout: 20,
      connect_timeout: 6,
      query_timeout: 10000,
      prepare: false,
      onnotice: () => {},
      ...(!local && { ssl: { rejectUnauthorized: true } }),
    })
    return {
      async query(statement, bindings = []) {
        // Statements below are constants. User values only ever enter the driver's parameter list.
        let index = 0
        return sql.unsafe(
          statement.replace(/\?/g, () => '$' + ++index),
          bindings,
        )
      },
      close: () => sql.end({ timeout: 3 }),
    }
  }

  const directory =
    process.env.CALLCO_DATA_DIR || (process.env.NODE_ENV !== 'production' && join(homedir(), '.callco-bpo'))
  if (!directory) throw new Error('A durable production database must be configured.')
  requirePrivatePath(directory)
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  requirePrivatePath(realpathSync(directory))
  if (process.platform !== 'win32' && statSync(directory).mode & 0o077) {
    throw new Error('The SQLite directory must be private to its owner.')
  }
  const filename = join(directory, 'inbox.sqlite')
  if (existsSync(filename) && !lstatSync(filename).isFile()) throw new Error('Invalid database file.')
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(filename)
  if (process.platform !== 'win32') chmodSync(filename, 0o600)
  db.exec('PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;')
  return {
    async query(statement, bindings = []) {
      return db.prepare(statement).all(...bindings)
    },
    close: () => db.close(),
  }
}

async function createInbox() {
  const { query, close } = await openDatabase()
  try {
    await query(`CREATE TABLE IF NOT EXISTS callco_submissions (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, received BIGINT NOT NULL,
      payload TEXT NOT NULL, resume BYTEA, fingerprint TEXT NOT NULL
    )`)
    await query('CREATE INDEX IF NOT EXISTS callco_received ON callco_submissions(received)')
    await query(`CREATE TABLE IF NOT EXISTS callco_limits (
      bucket TEXT PRIMARY KEY, expires BIGINT NOT NULL, attempts INTEGER NOT NULL
    )`)
    await query('CREATE INDEX IF NOT EXISTS callco_expiry ON callco_limits(expires)')
  } catch (error) {
    await close()
    throw error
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
