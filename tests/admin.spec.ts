import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { site } from '../content/defaults'

// Run this file alone against a fresh, disposable local database provisioned
// by scripts/admin.mjs create. Never record the password or session in traces.
test.use({ trace: 'off' })
const credentials = process.env.CALLCO_ADMIN_TEST_FILE
test.skip(!credentials, 'Set CALLCO_ADMIN_TEST_FILE to the generated test account file.')

test('admin session, editorial lifecycle and public site updates', async ({
  baseURL, browserName, request, playwright,
}) => {
  test.skip(browserName !== 'chromium', 'One API sequence per disposable database.')
  test.setTimeout(180_000)
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use an isolated local test server.')
  const origin = new URL(baseURL).origin
  const post = (action: string, data: object = {}, source = origin) =>
    request.post('/api/admin/' + action, { headers: { origin: source }, data, maxRedirects: 0 })

  for (const action of ['site', 'blog', 'upload', 'password', 'logout'])
    expect((await post(action)).status()).toBe(401)
  expect((await post('login', {}, 'https://other.invalid')).status()).toBe(403)
  // Exercise a counted failed attempt without locking out the test account.
  expect((await post('login', { username: 'admin', password: randomUUID() })).status()).toBe(401)
  const password = readFileSync(credentials!, 'utf8').match(/^Password: (\S+)$/m)?.[1]
  if (!password) throw new Error('Invalid generated test account file.')
  const login = await post('login', { username: 'admin', password })
  expect(login.status()).toBe(200)
  expect(login.headers()['cache-control']).toContain('no-store')

  // Use an independent cookie jar. The crawler user agent requests complete
  // metadata in the HTML head and a non-streamed status for missing articles.
  const visitor = await playwright.request.newContext({ baseURL, userAgent: 'Twitterbot/1.0' })
  async function read(path: string, status = 200) {
    const response = await visitor.get(path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(status)
    return response.text()
  }
  const slug = 'editor-test-' + randomUUID()
  const path = '/blog/' + slug
  const draft = {
    slug, title: 'Internal draft ' + slug, category: 'Careers', published: false,
  }
  const article = {
    ...draft, title: 'Practising a support call', published: true,
    summary: 'Prepare for a support call with a colleague.',
    intro: 'Choose a question to practise answering.',
    sections: [{ heading: 'Take turns', paragraphs: ['Switch roles after the first call.'] }],
  }
  let revision = 0
  async function writeBlog(event: { type: 'save' | 'delete'; article?: object; originalSlug?: string; slug?: string }) {
    const response = await post('blog', { ...event, revision })
    expect(response.status()).toBe(200)
    revision++
    const result = await response.json()
    expect(result.revision).toBe(revision)
    const found = result.value.some((entry: { slug: string }) => entry.slug === slug)
    expect(found).toBe(event.type === 'save')
  }
  async function checkPrivate() {
    expect(await read(path, 404)).not.toContain(draft.title)
    expect(await read('/blog')).not.toContain(slug)
    expect(await read('/sitemap.xml')).not.toContain(path)
  }
  try {
    expect((await post('site', {}, 'https://other.invalid')).status()).toBe(403)
    try {
      await writeBlog({ type: 'save', article: draft })
      await checkPrivate()
      expect((await post('blog', { type: 'save', article, originalSlug: slug, revision: 0 })).status()).toBe(409)
      await writeBlog({ type: 'save', article, originalSlug: slug })
      const html = await read(path)
      expect(html).toContain('<h1>' + article.title + '</h1>')
      expect(html).toContain('name="description" content="' + article.summary + '"')
      expect(html).toContain('property="og:type" content="article"')
      expect(html).toContain(article.sections[0].paragraphs[0])
      expect(await read('/blog')).toContain(path)
      expect(await read('/sitemap.xml')).toContain(path + '</loc>')
      const edited = { ...article, title: 'Reviewing a support call', summary: 'Compare notes after a call.' }
      await writeBlog({ type: 'save', article: edited, originalSlug: slug })
      const updated = await read(path)
      expect(updated).toContain('<h1>' + edited.title + '</h1>')
      expect(updated).toContain('name="description" content="' + edited.summary + '"')
      expect(updated).not.toContain(article.summary)
      await writeBlog({ type: 'save', article: { ...edited, published: false }, originalSlug: slug })
      await checkPrivate()
    } finally {
      if (revision > 0) await writeBlog({ type: 'delete', slug })
    }
    await checkPrivate()

    const closing = 'Contact our test team ' + randomUUID()
    const changed = { ...site, home: { ...site.home, closing } }
    const update = await post('site', { revision: 0, site: changed })
    expect(update.status()).toBe(200)
    try {
      expect((await update.json()).revision).toBe(1)
      expect((await post('site', { revision: 0, site })).status()).toBe(409)
      expect(await read('/')).toContain(closing)
    } finally {
      expect((await post('site', { revision: 1, site })).status()).toBe(200)
    }
    const reverted = await read('/')
    expect(reverted).not.toContain(closing)
    expect(reverted).toContain(site.home.closing)
  } finally {
    await visitor.dispose()
    expect((await post('logout')).status()).toBe(200)
    expect((await post('site')).status()).toBe(401)
  }
})
