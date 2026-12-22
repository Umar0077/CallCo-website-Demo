import 'server-only'
import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { createSession, deleteSession, hasSession, loginAttempt, replacePassword } from '@/database/accounts.mjs'
import { matches, passwordHash } from './password.mjs'

const secure = process.env.SITE_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production'
const key = secure ? '__Host-callco-admin' : 'callco-admin'
const duration = 8 * 60 * 60
const cookie = { path: '/', sameSite: 'strict', secure, httpOnly: true } as const
const hash = (s: string) => createHash('sha256').update(s).digest('hex')

export async function signedIn() {
  const token = (await cookies()).get(key)?.value
  if (!token || !/^[\w-]{43}$/.test(token)) return false
  return hasSession(hash(token), Date.now())
}

export async function signOut() {
  const jar = await cookies()
  const token = jar.get(key)?.value
  if (token) await deleteSession(hash(token))
  jar.set(key, '', { ...cookie, maxAge: 0 })
}

export async function authenticate(username: string, password: string, replacement?: string) {
  const now = Date.now()
  // Count before password verification, including parallel requests, even behind a shared proxy.
  const attempt = await loginAttempt(now)
  if (attempt.status !== 'ok') return attempt.status
  const { digest } = attempt
  if (!await matches(password, digest) || username !== 'admin') return 'invalid'
  if (replacement) {
    if (!await replacePassword(digest, await passwordHash(replacement))) return 'invalid'
    await signOut()
  } else {
    const token = randomBytes(32).toString('base64url')
    if (!await createSession(hash(token), now, now + duration * 1000, digest)) return 'invalid'
    ;(await cookies()).set(key, token, { ...cookie, maxAge: duration })
  }
  return 'ok'
}
