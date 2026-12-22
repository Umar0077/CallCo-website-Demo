import 'server-only'
import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { adminDB, matches, passwordHash } from './admin-store.mjs'

const secure = process.env.SITE_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production'
const key = secure ? '__Host-callco-admin' : 'callco-admin'
const duration = 8 * 60 * 60
const cookie = { path: '/', sameSite: 'strict', secure, httpOnly: true } as const
const hash = (s: string) => createHash('sha256').update(s).digest('hex')

export async function signedIn() {
  const token = (await cookies()).get(key)?.value
  if (!token || !/^[\w-]{43}$/.test(token)) return false
  return !!adminDB(false)?.prepare('SELECT 1 FROM sessions WHERE id=? AND expires>?').get(hash(token), Date.now())
}

export async function signOut() {
  const jar = await cookies()
  const token = jar.get(key)?.value
  if (token) adminDB(false)?.prepare('DELETE FROM sessions WHERE id=?').run(hash(token))
  jar.set(key, '', { ...cookie, maxAge: 0 })
}

export async function authenticate(username: string, password: string, replacement?: string) {
  const db = adminDB()!
  const now = Date.now()
  // Count before password verification, including parallel requests, even behind a shared proxy.
  const attempt = db.prepare(`UPDATE account SET
    attempts=CASE WHEN until_ms<=? THEN 1 ELSE attempts+1 END,
    until_ms=CASE WHEN until_ms<=? THEN ? ELSE until_ms END
    WHERE id=1 AND (until_ms<=? OR attempts<10) RETURNING digest`)
    .get(now, now, now + 5 * 60_000, now)
  if (!attempt) return db.prepare('SELECT 1 FROM account').get() ? 'limited' : 'disabled'
  const digest = String(attempt.digest)
  if (!await matches(password, digest) || username !== 'admin') return 'invalid'
  if (replacement) {
    const next = await passwordHash(replacement)
    const changed = db.prepare('UPDATE account SET digest=?, attempts=0 WHERE digest=?').run(next, digest)
    if (!changed.changes) return 'invalid'
    await signOut()
  } else {
    const token = randomBytes(32).toString('base64url')
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(now)
    // Never create a session for a credential reset while the hash was being checked.
    const result = db.prepare('INSERT INTO sessions SELECT ?,? FROM account WHERE digest=?')
      .run(hash(token), now + duration * 1000, digest)
    if (!result.changes) return 'invalid'
    db.prepare('UPDATE account SET attempts=0 WHERE digest=?').run(digest)
    ;(await cookies()).set(key, token, { ...cookie, maxAge: duration })
  }
  return 'ok'
}
