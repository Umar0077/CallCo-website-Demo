import { readFileSync } from 'node:fs'
import { connectFixture } from './google-fixture'
import { expect, test, type Locator } from '@playwright/test'

// Run alone on a fresh local test database. Keep admin credentials out of browser traces.
test.use({ trace: 'off', serviceWorkers: 'block' })
const credentials = process.env.CALLCO_ADMIN_TEST_FILE
test.skip(process.env.CALLCO_MARKETING_TEST !== '1' || !credentials, 'Requires a disposable marketing test site.')

async function fillIdentity(form: Locator) {
  await form.getByLabel('Full Name').fill('Private Name')
  await form.getByLabel('Email Address').fill('private@example.invalid')
  await form.getByLabel(/Phone/).fill('+1 202 555 0147')
  await form.getByRole('checkbox').check()
}

test('consent controls public analytics, private form data and campaign labels stay local', async ({
  baseURL, browserName, page, request,
}) => {
  test.skip(browserName !== 'chromium', 'One settings revision sequence per disposable database.')
  test.setTimeout(180_000)
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use an isolated local test server.')
  const origin = new URL(baseURL).origin
  const post = (action: string, data: object) =>
    request.post('/api/admin/' + action, { headers: { origin }, data, maxRedirects: 0 })
  const password = readFileSync(credentials!, 'utf8').match(/^Password: (\S+)$/m)?.[1]
  if (!password) throw new Error('Invalid generated test account file.')
  const initial = { measurementId: '', verification: '', pages: {}, links: [] }
  const measurementId = 'G-TEST012345'
  const verification = 'TEST_ONLY_VERIFICATION_VALUE'
  const requests: string[] = []
  const inquiries: string[] = []
  const applications: string[] = []
  await page.context().route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin) {
      if (url.hostname === 'www.google.com' && url.pathname === '/maps')
        return route.fulfill({ contentType: 'text/html', body: 'Map test' })
      requests.push(url.href)
      return route.fulfill({ contentType: 'application/javascript', body: '/* No external scripts */' })
    }
    if (url.pathname === '/api/contact') {
      inquiries.push(req.postData() ?? '')
      if (inquiries.length === 1) return route.fulfill({ status: 503, json: { ok: false } })
      return route.fulfill({ json: { ok: true } })
    }
    if (url.pathname === '/api/apply') {
      applications.push(req.postData() ?? '')
      return route.fulfill({ json: { ok: true } })
    }
    await route.continue()
  })

  const settings = page.getByRole('button', { name: 'Analytics settings' })
  const allow = page.getByRole('button', { name: 'Allow analytics' })
  const decline = page.getByRole('button', { name: 'Decline' })
  const nav = page.getByRole('navigation', { name: 'Primary' })
  const queue = () => page.evaluate(() => (window.dataLayer ?? []).map(row => {
    if (row && typeof row === 'object' && 'event' in row) return ['event', row.event, row]
    return Array.from(row as IArguments)
  }))
  const events = async (name: string) =>
    (await queue()).filter(row => row[0] === 'event' && row[1] === name).map(row => row[2])
  const disabled = () => page.evaluate(id => window[`ga-disable-${id}`], measurementId)

  let revision = 0
  async function exercise(managed: boolean) {
    const containerId = 'GTM-TEST0123'
    const marketing = {
      ...initial, tracking: true, verification,
      ...(managed ? { mode: 'gtm', containerId } : { measurementId }),
    }
    const save = await post('marketing', { revision, marketing })
    expect(save.status()).toBe(200)
    revision++
    requests.length = inquiries.length = applications.length = 0
    await page.evaluate(() => localStorage.removeItem('callco-analytics'))

    const response = await page.goto('/about?utm_source=privateSource&utm_medium=privateMedium&utm_campaign=privateCampaign&token=privateToken#privateFragment')
    expect(response?.headers()['content-security-policy']).toContain('https://www.googletagmanager.com')
    await expect(page.locator('meta[name="google-site-verification"]')).toHaveAttribute('content', verification)
    await expect(allow).toBeVisible()
    expect(requests).toEqual([])
    expect(await queue()).toEqual([])
    await decline.click()
    await page.reload()
    await settings.click()
    await expect(page.getByRole('heading', { name: /Analytics cookies Off/ })).toBeVisible()
    expect(requests).toEqual([])
    expect(await queue()).toEqual([])
    await allow.click()
    const script = managed ? 'gtm.js?id=' + containerId : 'gtag/js?id=' + measurementId
    await expect.poll(() => requests).toEqual(['https://www.googletagmanager.com/' + script])
    await expect.poll(() => events('page_view')).toHaveLength(1)
    expect(await events('gtm.js')).toHaveLength(managed ? 1 : 0)
    expect((await queue()).filter(row => row[0] === 'config')).toHaveLength(managed ? 0 : 1)
    if (managed) {
      expect(await page.evaluate(() => window.dataLayer?.some(row =>
        typeof row === 'object' && row !== null && 'event' in row && row.event === 'page_view',
      ))).toBe(true)
    }
    expect(await queue()).toContainEqual(['consent', 'update', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted',
    }])

    await nav.getByRole('link', { name: 'Contact' }).click()
    const form = page.getByRole('form', { name: 'Contact form' })
    await fillIdentity(form)
    await form.getByLabel('Message').fill('My private inquiry')
    const send = form.getByRole('button', { name: 'Send Message' })
    await send.click()
    await expect(form.getByRole('alert')).toBeVisible()
    expect(await events('generate_lead')).toEqual([])
    await send.click()
    await expect.poll(() => events('generate_lead')).toHaveLength(1)
    for (const value of ['privateSource', 'privateMedium', 'privateCampaign']) expect(inquiries[1]).toContain(value)
    await page.locator('footer a[href^="tel:"],footer a[href^="mailto:"],footer a[href^="https://wa.me/"]').evaluateAll(links => {
      for (const link of links) {
        if (!(link instanceof HTMLAnchorElement)) continue
        link.addEventListener('click', event => event.preventDefault(), { once: true })
        link.click()
      }
    })
    expect((await events('contact_click')).map(entry => entry.method).sort()).toEqual(['email', 'phone', 'whatsapp'])

    await nav.getByRole('link', { name: 'Careers' }).click()
    const application = page.getByRole('form', { name: 'Job application' })
    await fillIdentity(application)
    await application.getByLabel('City').fill('Private City')
    await application.getByLabel('Experience').fill('Private experience')
    await application.locator('input[type=file]').setInputFiles({
      name: 'private.pdf', mimeType: 'application/pdf', buffer: Buffer.from('Synthetic file for mocked endpoint'),
    })
    await application.getByRole('button', { name: 'Submit Application' }).click()
    await expect.poll(() => events('job_application_submit')).toHaveLength(1)
    expect(applications[0]).not.toContain('utm_')
    expect(await events('generate_lead')).toHaveLength(1)
    expect((await events('page_view')).map(entry => entry.page_location)).toEqual([
      origin + '/about', origin + '/contact', origin + '/careers',
    ])
    expect(JSON.stringify(await queue())).not.toMatch(/private|555 0147|utm_|mailto:|wa\.me|tel:/i)

    await page.evaluate(() => {
      document.cookie = '_ga_TEST012345=test; Path=/'
      history.pushState(null, '', '/admin/login')
    })
    await expect.poll(disabled).toBe(true)
    await expect(settings).toHaveCount(0)
    expect(await events('page_view')).toHaveLength(3)
    const admin = await page.goto('/admin/login')
    expect(admin?.headers()['content-security-policy']).not.toContain('googletagmanager')
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(await queue()).toEqual([])
    expect(requests).toHaveLength(1)

    await page.goto('/about')
    await expect.poll(() => events('page_view')).toHaveLength(1)
    await page.evaluate(() => {
      document.cookie = '_ga=test; Path=/'
      document.cookie = '_ga_TEST012345=test; Path=/'
    })
    await settings.click()
    await decline.click()
    await expect(settings).toBeFocused()
    expect(await disabled()).toBe(true)
    expect(await page.evaluate(() => document.cookie)).not.toContain('_ga')
    await nav.getByRole('link', { name: 'Services' }).click()
    await expect(page).toHaveURL('/services')
    expect(await events('page_view')).toHaveLength(1)
    expect(requests).toHaveLength(2)
  }

  expect((await post('login', { username: 'admin', password })).status()).toBe(200)
  try {
    await page.goto('/about')
    await expect(settings).toHaveCount(0)
    await expect(allow).toHaveCount(0)
    await connectFixture(request, origin)
    await test.step('Direct Analytics', () => exercise(false))
    await test.step('Tag Manager', () => exercise(true))
  } finally {
    try {
      if (revision) expect((await post('marketing', { revision, marketing: initial })).status()).toBe(200)
      await post('google-disconnect', {})
    } finally {
      expect((await post('logout', {})).status()).toBe(200)
    }
  }
})
