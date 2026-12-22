// Shared by the Node server and the private operator commands.
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import postgres from 'postgres'
import { initWebsite, initInbox } from './schema.mjs'

export function requirePrivatePath(path) {
  const diff = relative(realpathSync(process.cwd()), resolve(path))
  if (!isAbsolute(path) || !(isAbsolute(diff) || diff === '..' || diff.startsWith('..' + sep))) {
    throw new Error('Choose an absolute, private path outside this project.')
  }
}

function privateUrl(file) {
  requirePrivatePath(file)
  requirePrivatePath(realpathSync(file))
  const stat = lstatSync(file)
  if (!stat.isFile() || (process.platform !== 'win32' && (stat.mode & 0o077)))
    throw new Error('The database URL file must be private to its owner.')
  return readFileSync(file, 'utf8').trim()
}

let pool
export function postgresClient() {
  if (pool) return pool
  const { DATABASE_URL, DATABASE_URL_FILE } = process.env
  if (!DATABASE_URL && !DATABASE_URL_FILE) return null
  const url = DATABASE_URL || privateUrl(DATABASE_URL_FILE)
  let parsed
  try { parsed = new URL(url) } catch { throw new Error('Invalid PostgreSQL configuration.') }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname)
    throw new Error('Expected a PostgreSQL URL with a host.')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)
  pool = postgres(url, {
    max: 4, idle_timeout: 20, connect_timeout: 6, query_timeout: 15,
    prepare: false, onnotice: () => {},
    connection: { application_name: 'callco' },
    ...(!local && { ssl: { rejectUnauthorized: true } }),
  })
  return pool
}

/** @typedef {{ postgres: boolean, query: (statement: string, bindings?: any[]) => Promise<any[]>, close: () => void | Promise<void> }} Database */

/** @returns {Database | null} */
export function postgresDatabase() {
  const sql = postgresClient()
  if (!sql) return null
  return {
    postgres: true,
    async query(statement, bindings = []) {
      // Statements are constants. Values are always sent separately.
      let index = 0
      return sql.unsafe(statement.replace(/\?/g, () => '$' + ++index), bindings)
    },
    close: () => sql.end({ timeout: 3 }),
  }
}

/** @returns {Promise<Database | null>} */
async function connect(name, initialize) {
  // PostgreSQL is provisioned explicitly by scripts/init-postgres.mjs.
  const configured = postgresDatabase()
  if (configured) return configured

  const directory = process.env.CALLCO_DATA_DIR ||
    (process.env.NODE_ENV !== 'production' && join(homedir(), '.callco-bpo'))
  if (!directory) return null
  requirePrivatePath(directory)
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  requirePrivatePath(realpathSync(directory))
  if (process.platform !== 'win32' && (statSync(directory).mode & 0o077))
    throw new Error('The SQLite directory must be private to its owner.')
  const filename = join(directory, name)
  if (existsSync(filename) && !lstatSync(filename).isFile()) throw new Error('Invalid database file.')
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(filename)
  /** @type {Database} */
  const connection = {
    postgres: false,
    async query(statement, bindings = []) {
      return db.prepare(statement).all(...bindings)
    },
    close: () => db.close(),
  }
  try {
    if (process.platform !== 'win32') chmodSync(filename, 0o600)
    db.exec('PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;')
    await initialize(connection)
    return connection
  } catch (error) {
    db.close()
    throw error
  }
}

/** @type {Promise<Database | null> | undefined} */
let website

// A deployment without storage may still serve the bundled, read-only site.
export function optionalWebsite() {
  website ??= connect('website.sqlite', initWebsite).catch(error => {
    website = undefined
    throw error
  })
  return website
}

export async function requireWebsite() {
  const db = await optionalWebsite()
  if (!db) throw new Error('Configure persistent administrator storage.')
  return db
}

export async function closeWebsite() {
  const db = await website
  website = undefined
  await db?.close()
}

export async function openInbox() {
  const db = await connect('inbox.sqlite', initInbox)
  if (!db) throw new Error('A durable production database must be configured.')
  return db
}
