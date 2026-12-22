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
 * @returns {Promise<{status: 'ok', digest: string} | {status: 'disabled' | 'limited'}>}
 */
export async function loginAttempt(now) {
  const db = await requireWebsite()
  const [attempt] = await db.query(`UPDATE account SET
    attempts=CASE WHEN until_ms<=? THEN 1 ELSE attempts+1 END,
    until_ms=CASE WHEN until_ms<=? THEN ? ELSE until_ms END
    WHERE id=1 AND (until_ms<=? OR attempts<10) RETURNING digest`, [now, now, now + 5 * 60_000, now])
  if (attempt) return { status: 'ok', digest: String(attempt.digest) }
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
}
