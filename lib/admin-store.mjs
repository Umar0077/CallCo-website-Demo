// Only imported by the server and the offline account provisioning command.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { chmodSync, existsSync, lstatSync, mkdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { requirePrivatePath } from './inbox.mjs'

let connection
export function adminDB(required = true) {
  if (connection) return connection
  const dir = process.env.CALLCO_DATA_DIR ||
    (process.env.NODE_ENV !== 'production' && join(homedir(), '.callco-bpo'))
  if (!dir) {
    if (!required) return null
    throw new Error('A persistent CALLCO_DATA_DIR is required.')
  }
  requirePrivatePath(dir)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  requirePrivatePath(realpathSync(dir))
  if (process.platform !== 'win32' && statSync(dir).mode & 0o077)
    throw new Error('The admin directory must be private to its owner.')
  const file = join(dir, 'website.sqlite')
  if (existsSync(file) && !lstatSync(file).isFile()) throw new Error('Invalid website database file.')
  const db = new DatabaseSync(file)
  if (process.platform !== 'win32') chmodSync(file, 0o600)
  db.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS account (
      id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, until_ms INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS documents (name TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS images (path TEXT PRIMARY KEY, data BLOB NOT NULL);
    CREATE TRIGGER IF NOT EXISTS reset_sessions AFTER UPDATE OF digest ON account
      BEGIN DELETE FROM sessions; END;
  `)
  connection = db
  return db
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
