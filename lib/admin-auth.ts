import 'server-only'
import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { adminDB, matches, passwordHash, replacePassword } from './admin-store.mjs'

const secure = process.env.SITE_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production'
const key = secure ? '__Host-callco-admin' : 'callco-admin'
const duration = 8 * 60 * 60
const cookie = { path: '/', sameSite: 'strict', secure, httpOnly: true } as const
const hash = (s: string) => createHash('sha256').update(s).digest('hex')

export async function signedIn() {
  const token = (await cookies()).get(key)?.value
  if (!token || !/^[\w-]{43}$/.test(token)) return false
  const db = await adminDB(false)
  if (!db) return false
  const query = db.postgres
    ? 'SELECT 1 FROM sessions s JOIN account a ON a.id=1 AND a.generation=s.generation WHERE s.id=? AND s.expires>?'
    : 'SELECT 1 FROM sessions WHERE id=? AND expires>?'
  return (await db.query(query, [hash(token), Date.now()])).length === 1
}

export async function signOut() {
  const jar = await cookies()
  const token = jar.get(key)?.value
  if (token) await (await adminDB(false))?.query('DELETE FROM sessions WHERE id=?', [hash(token)])
  jar.set(key, '', { ...cookie, maxAge: 0 })
}

export async function authenticate(username: string, password: string, replacement?: string) {
  const db = (await adminDB())!
  const now = Date.now()
  // Count before password verification, including parallel requests, even behind a shared proxy.
  const [attempt] = await db.query(`UPDATE account SET
    attempts=CASE WHEN until_ms<=? THEN 1 ELSE attempts+1 END,
    until_ms=CASE WHEN until_ms<=? THEN ? ELSE until_ms END
    WHERE id=1 AND (until_ms<=? OR attempts<10) RETURNING digest`, [now, now, now + 5 * 60_000, now])
  if (!attempt) return (await db.query('SELECT 1 FROM account')).length ? 'limited' : 'disabled'
  const digest = String(attempt.digest)
  if (!await matches(password, digest) || username !== 'admin') return 'invalid'
  if (replacement) {
    if (!await replacePassword(db, digest, await passwordHash(replacement))) return 'invalid'
    await signOut()
  } else {
    const token = randomBytes(32).toString('base64url')
    await db.query('DELETE FROM sessions WHERE expires<=?', [now])
    // Never create a session for a credential reset while the hash was being checked.
    const insert = db.postgres
      ? 'INSERT INTO sessions(id,expires,generation) SELECT ?,?,generation FROM account WHERE digest=? RETURNING id'
      : 'INSERT INTO sessions(id,expires) SELECT ?,? FROM account WHERE digest=? RETURNING id'
    const rows = await db.query(insert, [hash(token), now + duration * 1000, digest])
    if (!rows.length) return 'invalid'
    await db.query('UPDATE account SET attempts=0 WHERE digest=?', [digest])
    ;(await cookies()).set(key, token, { ...cookie, maxAge: duration })
  }
  return 'ok'
}
