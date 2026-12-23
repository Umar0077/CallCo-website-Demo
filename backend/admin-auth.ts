import 'server-only'
import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import {
  createSession, createViewer, createViewerSession, deleteSession, deleteViewer,
  hasSession, hasViewerSession, loginAttempt, replacePassword, viewerAccount, viewerNames,
} from '@/database/accounts.mjs'
import { matches, passwordHash } from './password.mjs'

const secure = process.env.SITE_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production'
const key = secure ? '__Host-callco-admin' : 'callco-admin'
const duration = 8 * 60 * 60
const cookie = { path: '/', sameSite: 'strict', secure, httpOnly: true } as const
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const validViewer = (name: string) => name !== 'admin' && /^[a-z][a-z0-9_.-]{2,39}$/.test(name)

async function sessionId() {
  const token = (await cookies()).get(key)?.value
  return token && /^[\w-]{43}$/.test(token) ? hash(token) : null
}

export async function superSessionId() {
  const id = await sessionId()
  return id && await hasSession(id, Date.now()) ? id : null
}

// Existing write and private-data endpoints remain restricted to the owner.
export async function signedIn() {
  return !!await superSessionId()
}

export async function adminRole(): Promise<'super' | 'reports' | null> {
  const id = await sessionId()
  if (!id) return null
  if (await hasSession(id, Date.now())) return 'super'
  return await hasViewerSession(id, Date.now()) ? 'reports' : null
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
  const owner = username === 'admin'
  const viewer = validViewer(username) ? await viewerAccount(username) : undefined
  // Unknown usernames still incur the same password verification cost.
  if (!await matches(password, viewer?.digest ?? attempt.digest) || (!owner && !viewer)) return 'invalid'
  if (replacement !== undefined) {
    if (!owner || !await signedIn()) return 'invalid'
    const next = await passwordHash(replacement)
    if (!await signedIn() || !await replacePassword(attempt.digest, next)) return 'invalid'
    await signOut()
  } else {
    const token = randomBytes(32).toString('base64url')
    const expires = now + duration * 1000
    const created = viewer
      ? await createViewerSession(hash(token), now, expires, viewer, attempt)
      : await createSession(hash(token), now, expires, attempt.digest)
    if (!created) return 'invalid'
    ;(await cookies()).set(key, token, { ...cookie, maxAge: duration })
  }
  return 'ok'
}

export async function addViewer(username: string, password: string): Promise<boolean> {
  if (!validViewer(username) || password.length < 15 || password.length > 256 || !await signedIn()) return false
  const digest = await passwordHash(password)
  return await signedIn() && createViewer(username, digest)
}

export async function removeViewer(username: string): Promise<boolean> {
  return validViewer(username) && await signedIn() && deleteViewer(username)
}

export async function listViewers(): Promise<string[]> {
  if (!await signedIn()) throw new Error('Super Admin access required.')
  return viewerNames()
}
