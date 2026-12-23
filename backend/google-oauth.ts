import 'server-only'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { readDocument, writeDocument } from '@/database/content.mjs'
import { superSessionId } from './admin-auth'
import { setting } from './private-settings'

const documentName = 'google-oauth'
const callback = '/api/admin/google/callback'
const scopes = [
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/webmasters',
]
const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
}
const hash = (value: string) => createHash('sha256').update(value).digest('base64url')
const random = () => randomBytes(32).toString('base64url')

async function configuration() {
  const url = new URL(process.env.SITE_URL || '')
  const secure = url.protocol === 'https:'
  if ((!secure && !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash)
    throw new Error('Invalid site origin.')
  const [id, secret, encoded] = await Promise.all([
    setting('GOOGLE_CLIENT_ID'), setting('GOOGLE_CLIENT_SECRET'), setting('GOOGLE_TOKEN_KEY'),
  ])
  const key = Buffer.from(encoded, 'base64')
  if (!id || !secret || key.length !== 32 || key.toString('base64') !== encoded)
    throw new Error('Google is not configured.')
  return { id, secret, key, secure, origin: url.origin, host: url.host, redirect: url.origin + callback }
}
type Config = Awaited<ReturnType<typeof configuration>>

// Authenticate the purpose, deployment and client alongside each encrypted value.
function context(config: Config, purpose: string) {
  return Buffer.from(JSON.stringify([documentName, 1, config.origin, config.id, purpose]))
}

function seal(config: Config, purpose: string, value: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', config.key, iv)
  cipher.setAAD(context(config, purpose))
  return Buffer.concat([iv, cipher.update(value, 'utf8'), cipher.final(), cipher.getAuthTag()]).toString('base64url')
}

function open(config: Config, purpose: string, value: string) {
  const data = Buffer.from(value, 'base64url')
  if (data.length <= 28 || data.toString('base64url') !== value) throw new Error('Invalid Google credentials.')
  const cipher = createDecipheriv('aes-256-gcm', config.key, data.subarray(0, 12), { authTagLength: 16 })
  cipher.setAAD(context(config, purpose))
  cipher.setAuthTag(data.subarray(-16))
  return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString('utf8')
}

async function grant() {
  return await readDocument(documentName) ?? { revision: 0, body: '' }
}

async function saveGrant(config: Config, revision: number, refresh: string) {
  const encrypted = seal(config, 'refresh-' + (revision + 1), refresh)
  if (!await writeDocument(documentName, revision, encrypted)) throw new Error('Google connection changed.')
}

export async function googleConnection(): Promise<{ configured: boolean; connected: boolean }> {
  const config = await configuration().catch(() => null)
  if (!config) return { configured: false, connected: false }
  const row = await grant()
  try {
    return { configured: true, connected: !!row.body && !!open(config, 'refresh-' + row.revision, row.body) }
  } catch {
    return { configured: true, connected: false }
  }
}

function post(endpoint: 'token' | 'revoke', fields: Record<string, string>) {
  return fetch('https://oauth2.googleapis.com/' + endpoint, {
    method: 'POST', body: new URLSearchParams(fields), cache: 'no-store',
    signal: AbortSignal.timeout(10_000), redirect: 'error',
  })
}

const tokens = z.object({
  access_token: z.string().regex(/^[!-~]+$/),
  token_type: z.string().regex(/^Bearer$/i),
  refresh_token: z.string().min(1).optional(),
  scope: z.string().optional(),
})

async function exchange(config: Config, fields: Record<string, string>, refreshRevision?: number) {
  const response = await post('token', { ...fields, client_id: config.id, client_secret: config.secret })
  const body = await response.json().catch(() => null)
  const result = tokens.safeParse(body)
  if (!response.ok || !result.success) {
    if (refreshRevision !== undefined && response.status === 400 && body?.error === 'invalid_grant')
      await writeDocument(documentName, refreshRevision, '')
    throw new Error('Google authorization failed.')
  }
  const granted = result.data.scope?.split(' ')
  if ((granted || refreshRevision === undefined) && !scopes.every(scope => granted?.includes(scope)))
    throw new Error('Google permissions are incomplete.')
  return result.data
}

export async function googleAccessToken(): Promise<string> {
  const config = await configuration()
  const row = await grant()
  const refresh = open(config, 'refresh-' + row.revision, row.body)
  const data = await exchange(config, { grant_type: 'refresh_token', refresh_token: refresh }, row.revision)
  if (data.refresh_token && data.refresh_token !== refresh)
    await saveGrant(config, row.revision, data.refresh_token)
  else if ((await grant()).revision !== row.revision)
    throw new Error('Google connection changed.')
  return data.access_token
}

export class GoogleRevocationError extends Error {}

export async function disconnectGoogle(): Promise<void> {
  const row = await grant()
  // Advance the revision even if no grant exists. This invalidates pending consent flows.
  if (!await writeDocument(documentName, row.revision, '')) throw new Error('Google connection changed.')
  if (!row.body) return
  try {
    const token = open(await configuration(), 'refresh-' + row.revision, row.body)
    const response = await post('revoke', { token })
    if (!response.ok) throw new Error()
  } catch {
    throw new GoogleRevocationError('Disconnected locally. Revoke this app in your Google Account.')
  }
}

const flow = z.object({
  state: z.string().length(43),
  verifier: z.string().length(43),
  session: z.string().length(64),
  revision: z.number().int().nonnegative(),
  expires: z.number().int(),
  code: z.string().optional(),
})

const cookieName = (config: Config) => config.secure ? '__Host-callco-google' : 'callco-google'
async function setFlow(config: Config, value: string, maxAge: number) {
  const jar = await cookies()
  jar.set(cookieName(config), value, { maxAge, path: '/', secure: config.secure, httpOnly: true, sameSite: 'lax' })
}

function redirect(location: string) {
  return new Response(null, { status: 303, headers: { ...headers, Location: location } })
}

function validHost(request: Request, config: Config) {
  return (request.headers.get('host') || new URL(request.url).host).toLowerCase() === config.host
}

function fromAdmin(request: Request, config: Config) {
  const site = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  const referrer = request.headers.get('referer')
  if (!validHost(request, config) || (origin && origin !== config.origin) || (site && site !== 'same-origin'))
    return false
  return site === 'same-origin' || origin === config.origin || referrer?.startsWith(config.origin + '/')
}

export async function connectGoogle(request: Request) {
  try {
    const id = await superSessionId()
    if (!id) return new Response(null, { status: 401, headers })
    const config = await configuration()
    if (request.method !== 'GET' || !fromAdmin(request, config)) return new Response(null, { status: 403, headers })
    const state = random()
    const verifier = random()
    const pending = {
      state, verifier, session: id, revision: (await grant()).revision, expires: Date.now() + 600_000,
    }
    await setFlow(config, seal(config, 'consent', JSON.stringify(pending)), 600)
    const params = new URLSearchParams({
      client_id: config.id, redirect_uri: config.redirect, response_type: 'code',
      scope: scopes.join(' '), access_type: 'offline', prompt: 'consent',
      state, code_challenge_method: 'S256', code_challenge: hash(verifier),
    })
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params)
  } catch {
    return redirect('/admin?google=error')
  }
}

// A cross-site chain of redirects can omit the Strict administrator cookie.
// Start a fresh same-site navigation without passing Google's code or state in its URL.
function continueHere(success: boolean) {
  const path = success ? callback + '?finish=1' : '/admin?google=error'
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="refresh" content="0;url=${path}">
    <title>Returning to CallCo</title><p><a href="${path}">Continue to CallCo</a></p></html>`, {
    headers: {
      ...headers, 'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    },
  })
}

export async function googleCallback(request: Request) {
  const params = new URL(request.url).searchParams
  const finish = params.get('finish') === '1'
  try {
    const config = await configuration()
    if (request.method !== 'GET' || !validHost(request, config)) return new Response(null, { status: 403, headers })
    const cookie = (await cookies()).get(cookieName(config))?.value
    if (!cookie) throw new Error()
    const pending = flow.parse(JSON.parse(open(config, finish ? 'return' : 'consent', cookie)))
    if (pending.expires <= Date.now()) throw new Error()
    if (!finish) {
      if (params.getAll('state').length !== 1 || params.get('state') !== pending.state) throw new Error()
      const code = params.get('code')
      if (params.has('error') || params.getAll('code').length !== 1 || !code || !/^[!-~]{1,1600}$/.test(code)) {
        await setFlow(config, '', 0)
        return continueHere(false)
      }
      const expires = Math.min(pending.expires, Date.now() + 90_000)
      const sealed = seal(config, 'return', JSON.stringify({ ...pending, expires, code }))
      await setFlow(config, sealed, 90)
      return continueHere(true)
    }
    await setFlow(config, '', 0)
    if (!pending.code || pending.session !== await superSessionId() ||
        pending.revision !== (await grant()).revision) throw new Error()
    const data = await exchange(config, {
      grant_type: 'authorization_code', code: pending.code, redirect_uri: config.redirect,
      code_verifier: pending.verifier,
    })
    if (!data.refresh_token || pending.expires <= Date.now() || pending.session !== await superSessionId()) throw new Error()
    await saveGrant(config, pending.revision, data.refresh_token)
    return redirect(config.origin + '/admin?google=connected')
  } catch {
    return finish ? redirect('/admin?google=error') : continueHere(false)
  }
}
