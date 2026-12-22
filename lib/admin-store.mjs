// Only imported by the server and private operator commands.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { openDatabase } from './database.mjs'

export async function initAdmin({ query, postgres }) {
  await query(`CREATE TABLE IF NOT EXISTS account (
    id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0, until_ms BIGINT NOT NULL DEFAULT 0
    ${postgres ? ', generation INTEGER NOT NULL DEFAULT 1' : ''}
  )`)
  await query(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, expires BIGINT NOT NULL
    ${postgres ? ', generation INTEGER NOT NULL' : ''}
  )`)
  await query('CREATE TABLE IF NOT EXISTS documents (name TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL)')
  await query('CREATE TABLE IF NOT EXISTS images (path TEXT PRIMARY KEY, data BYTEA NOT NULL)')
  if (!postgres) {
    await query(`CREATE TRIGGER IF NOT EXISTS reset_sessions AFTER UPDATE OF digest ON account
      BEGIN DELETE FROM sessions; END`)
  }
}

async function connect() {
  const db = await openDatabase('website.sqlite', false)
  if (db && !db.postgres) {
    try { await initAdmin(db) } catch (error) {
      await db.close()
      throw error
    }
  }
  return db
}

/** @type {ReturnType<typeof connect> | undefined} */
let connection
export async function adminDB(required = true) {
  connection ??= connect().catch(error => {
    connection = undefined
    throw error
  })
  const db = await connection
  if (!db && required) throw new Error('Configure persistent administrator storage.')
  return db
}

// PostgreSQL sessions carry a generation so a reset invalidates even concurrent sign-ins.
// SQLite uses the existing reset_sessions trigger and serializes writers.
export async function replacePassword(db, digest, next) {
  const increment = db.postgres ? ', generation=generation+1' : ''
  const rows = await db.query(
    `UPDATE account SET digest=?, attempts=0, until_ms=0${increment} WHERE id=1 AND digest=? RETURNING id`,
    [next, digest],
  )
  return rows.length === 1
}

function derive(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 },
      (err, result) => err ? reject(err) : resolve(result))
  })
}

export async function passwordHash(password) {
  const salt = randomBytes(24).toString('hex')
  return salt + ':' + (await derive(password, salt)).toString('hex')
}

export async function matches(password, digest) {
  const [salt, hash] = digest.split(':')
  return timingSafeEqual(await derive(password, salt), Buffer.from(hash, 'hex'))
}
