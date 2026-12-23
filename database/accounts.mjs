import { randomUUID } from 'node:crypto'
import { optionalWebsite, requireWebsite } from './connection.mjs'

/** @returns {Promise<string | undefined>} */
export async function currentDigest() {
  const db = await requireWebsite()
  const [account] = await db.query('SELECT digest FROM account WHERE id=1')
  return account?.digest
}

/** @param {string} digest */
export async function createAccount(digest) {
  const db = await requireWebsite()
  await db.query('INSERT INTO account(id,digest) VALUES(1,?)', [digest])
}

/**
 * Count attempts atomically before password verification, including parallel requests.
 * @param {number} now
 * @returns {Promise<{status: 'ok', digest: string, until: number} | {status: 'disabled' | 'limited'}>}
 */
export async function loginAttempt(now) {
  const db = await requireWebsite()
  const [attempt] = await db.query(`UPDATE account SET
    attempts=CASE WHEN until_ms<=? THEN 1 ELSE attempts+1 END,
    until_ms=CASE WHEN until_ms<=? THEN ? ELSE until_ms END
    WHERE id=1 AND (until_ms<=? OR attempts<10) RETURNING digest, until_ms`, [now, now, now + 5 * 60_000, now])
  if (attempt) return { status: 'ok', digest: String(attempt.digest), until: Number(attempt.until_ms) }
  const exists = (await db.query('SELECT 1 FROM account')).length > 0
  return { status: exists ? 'limited' : 'disabled' }
}

/**
 * PostgreSQL sessions have a generation so a reset invalidates even concurrent sign-ins.
 * SQLite serializes writers and uses the reset_sessions trigger.
 * @param {string} digest
 * @param {string} next
 */
export async function replacePassword(digest, next) {
  const db = await requireWebsite()
  const increment = db.postgres ? ', generation=generation+1' : ''
  const rows = await db.query(
    `UPDATE account SET digest=?, attempts=0, until_ms=0${increment} WHERE id=1 AND digest=? RETURNING id`,
    [next, digest],
  )
  return rows.length === 1
}

/**
 * @param {string} id
 * @param {number} now
 */
export async function hasSession(id, now) {
  const db = await optionalWebsite()
  if (!db) return false
  const query = db.postgres
    ? 'SELECT 1 FROM sessions s JOIN account a ON a.id=1 AND a.generation=s.generation WHERE s.id=? AND s.expires>?'
    : 'SELECT 1 FROM sessions WHERE id=? AND expires>?'
  return (await db.query(query, [id, now])).length === 1
}

/**
 * Only insert if the password is still current after verification.
 * @param {string} id
 * @param {number} now
 * @param {number} expires
 * @param {string} digest
 */
export async function createSession(id, now, expires, digest) {
  const db = await requireWebsite()
  await db.query('DELETE FROM sessions WHERE expires<=?', [now])
  const insert = db.postgres
    ? 'INSERT INTO sessions(id,expires,generation) SELECT ?,?,generation FROM account WHERE digest=? RETURNING id'
    : 'INSERT INTO sessions(id,expires) SELECT ?,? FROM account WHERE digest=? RETURNING id'
  const rows = await db.query(insert, [id, expires, digest])
  if (!rows.length) return false
  await db.query('UPDATE account SET attempts=0 WHERE digest=?', [digest])
  return true
}

/** @param {string} id */
export async function deleteSession(id) {
  const db = await optionalWebsite()
  await db?.query('DELETE FROM sessions WHERE id=?', [id])
  await db?.query('DELETE FROM report_sessions WHERE id=?', [id])
}

/** @param {string} username @param {string} digest */
export async function createViewer(username, digest) {
  const db = await requireWebsite()
  const rows = await db.query(
    'INSERT INTO report_viewers(id,username,digest) VALUES(?,?,?) ON CONFLICT(username) DO NOTHING RETURNING id',
    [randomUUID(), username, digest],
  )
  return rows.length === 1
}

/** @param {string} username */
export async function deleteViewer(username) {
  const db = await requireWebsite()
  const rows = await db.query('DELETE FROM report_viewers WHERE username=? RETURNING id', [username])
  return rows.length === 1
}

export async function viewerNames() {
  const db = await requireWebsite()
  const rows = await db.query('SELECT username FROM report_viewers ORDER BY username')
  return rows.map(row => String(row.username))
}

/** @param {string} username */
export async function viewerAccount(username) {
  const db = await requireWebsite()
  const [row] = await db.query('SELECT id,digest FROM report_viewers WHERE username=?', [username])
  return row ? { id: String(row.id), digest: String(row.digest) } : undefined
}

/**
 * A recreated username gets a new ID. A login begun before deletion or an owner
 * password reset must never attach to the new account or session generation.
 * @param {string} id
 * @param {number} now
 * @param {number} expires
 * @param {{id: string, digest: string}} viewer
 * @param {{digest: string, until: number}} attempt
 */
export async function createViewerSession(id, now, expires, viewer, attempt) {
  const db = await requireWebsite()
  await db.query('DELETE FROM report_sessions WHERE expires<=?', [now])
  const rows = await db.query(`INSERT INTO report_sessions(id,expires,viewer_id${db.postgres ? ',generation' : ''})
    SELECT ?,?,v.id${db.postgres ? ',a.generation' : ''} FROM report_viewers v JOIN account a ON a.id=1
    WHERE v.id=? AND v.digest=? AND a.digest=? RETURNING id`,
    [id, expires, viewer.id, viewer.digest, attempt.digest])
  if (!rows.length) return false
  // A valid viewer login must not clear failed attempts against other accounts.
  await db.query('UPDATE account SET attempts=attempts-1 WHERE id=1 AND attempts>0 AND until_ms=? AND digest=?',
    [attempt.until, attempt.digest])
  return true
}

/** @param {string} id @param {number} now */
export async function hasViewerSession(id, now) {
  const db = await optionalWebsite()
  if (!db) return false
  const rows = await db.query(`SELECT 1 FROM report_sessions s JOIN report_viewers v ON v.id=s.viewer_id
    JOIN account a ON a.id=1 ${db.postgres ? 'AND a.generation=s.generation' : ''}
    WHERE s.id=? AND s.expires>?`, [id, now])
  return rows.length === 1
}
