import { expect, type APIRequestContext } from '@playwright/test'

export async function connectFixture(request: APIRequestContext, origin: string) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error('Use a loopback Google fixture.')
  const start = await request.get('/api/admin/google/connect', { headers: { origin }, maxRedirects: 0 })
  expect(start.status()).toBe(303)
  const auth = new URL(start.headers().location, origin)
  expect(auth.hostname).toBe('accounts.google.com')
  expect(auth.searchParams.get('client_id')).toBe('callco-loopback-test.invalid')
  expect(auth.searchParams.get('code_challenge_method')).toBe('S256')
  const callback = '/api/admin/google/callback'
  expect(auth.searchParams.get('redirect_uri')).toBe(origin + callback)
  const handoff = await request.get(callback, { params: { state: auth.searchParams.get('state')!, code: 'loopback-only' }, maxRedirects: 0 })
  expect(handoff.headers()['referrer-policy']).toBe('no-referrer')
  expect(await handoff.text()).toContain('finish=1')
  const finish = await request.get(callback + '?finish=1', { maxRedirects: 0 })
  expect(finish.headers().location).toContain('/admin?google=connected')
}
