// Preload only on the isolated Playwright server. No credentials or traffic leave the fixture.
const { randomBytes, randomUUID } = require('node:crypto')
const env = process.env
if (env.CALLCO_MARKETING_TEST !== '1' || !env.CALLCO_ADMIN_TEST_FILE ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(env.SITE_URL) || env.GOOGLE_CLIENT_SECRET ||
    env.GOOGLE_CLIENT_SECRET_FILE || env.GOOGLE_TOKEN_KEY || env.GOOGLE_TOKEN_KEY_FILE)
  throw new Error('Expected isolated test credentials and a loopback server')
env.GOOGLE_CLIENT_ID = 'callco-loopback-test.invalid'
env.GOOGLE_CLIENT_SECRET = randomUUID()
env.GOOGLE_TOKEN_KEY = randomBytes(32).toString('base64')
env.WEB3FORMS_ACCESS_KEY = randomUUID()
const original = global.fetch
global.fetch = async function mockGoogle(input, options) {
  const url = new URL(input.url || input)
  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return original(input, options)
  const request = new Request(input, options)
  if (url.href === 'https://oauth2.googleapis.com/token') {
    const fields = new URLSearchParams(await request.text())
    if (fields.get('client_secret') !== env.GOOGLE_CLIENT_SECRET ||
      !(fields.get('refresh_token') === 'fixture-refresh' || fields.get('code') === 'loopback-only'))
      return Response.json({ error: 'invalid_grant' }, { status: 400 })
    return Response.json({ access_token: 'fixture-access', refresh_token: 'fixture-refresh', token_type: 'Bearer',
      scope: 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters' })
  }
  if (url.href === 'https://oauth2.googleapis.com/revoke') return Response.json({})
  if (request.headers.get('authorization') !== 'Bearer fixture-access') throw new Error('Unexpected external request')
  if (url.hostname === 'analyticsadmin.googleapis.com')
    return Response.json({ accountSummaries: [{ propertySummaries: [{ property:'properties/123',displayName:'Test web' }] }] })
  if (url.hostname === 'analyticsdata.googleapis.com')
    return Response.json({ reports: Array.from({length:5}, () => ({})) })
  if (url.hostname === 'www.googleapis.com') {
    if (request.method === 'GET')
      return Response.json({ siteEntry: [{ siteUrl:env.SITE_URL + '/',permissionLevel:'siteOwner' }] })
    return Response.json({})
  }
  throw new Error('Unrecognized test endpoint')
}
