import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { connectFixture } from './google-fixture'

test.use({ trace: 'off', serviceWorkers: 'block' })
test.skip(process.env.CALLCO_MARKETING_TEST !== '1' || !process.env.CALLCO_ADMIN_TEST_FILE, 'Requires the isolated marketing fixture.')
test('Super Admin manages marketing, viewer can only see shared reports', async ({ page, baseURL, request, browserName }) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(150000)
  const origin = new URL(baseURL!).origin
  if (new URL(origin).hostname !== '127.0.0.1') throw new Error('Local only')
  const options = { headers: { origin }, maxRedirects: 0 }
  const post = (action: string, data: object = {}) =>
    page.request.post('/api/admin/' + action, { ...options, data })
  const viewerPost = (action: string, data: object = {}) =>
    request.post('/api/admin/' + action, { ...options, data })
  const password = readFileSync(process.env.CALLCO_ADMIN_TEST_FILE!, 'utf8').match(/^Password: (\S+)$/m)?.[1]
  if (!password) throw new Error('No test credentials')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const save = async () => {
    await button('Save changes').click()
    await expect(page.getByText('Changes saved', {exact: true})).toBeVisible()
  }
  const viewer = { username: 'review-' + randomUUID().slice(0,8), password: randomUUID() }
  expect((await request.get('/api/admin/leads')).status()).toBe(401)
  expect((await post('google-reports', { days: 28 })).status()).toBe(401)
  expect((await post('login', { username: 'admin', password })).status()).toBe(200)
  await page.context().route('https://**/*', route => route.abort())
  try {
    await page.goto('/admin')
    await button('Analytics').click()
    await expect(page.getByRole('heading', { name: 'Not Connected' })).toBeVisible()
    await button('Report access').click()
    await page.locator('#viewer').fill(viewer.username)
    await page.locator('#newPassword').fill(viewer.password)
    await button('Add viewer').click()
    await expect(page.getByText('Report viewer added.')).toBeVisible()
    expect((await viewerPost('login', viewer)).status()).toBe(200)
    for (const action of ['google-status','google-disconnect','google-sitemap','marketing','password','blog','viewers','viewer-create','viewer-remove']) {
      expect((await viewerPost(action)).status(), action).toBe(403)
    }
    expect((await request.get('/api/admin/google/connect', options)).status()).toBe(401)
    expect((await request.get('/api/admin/leads')).status()).toBe(401)
    const viewerPage = await (await request.get('/admin')).text()
    expect(viewerPage).toContain('Report viewer')
    expect(viewerPage).not.toContain('Google tools')
    expect((await viewerPost('google-reports', { days: 28 })).status()).toBe(200)
    await connectFixture(page.request, origin)
    await button('Google tools').click()
    await page.locator('#ga-property').selectOption('123')
    await page.locator('#site-property').selectOption(origin + '/')
    await page.locator('#gsc').fill('<meta name="google-site-verification" content="EXAMPLE_ONLY_123456789" />')
    await page.locator('#gtm').fill('GTM-TEST014')
    await page.locator('#method').selectOption('gtm')
    await save()
    await expect(page.getByText('Verified owner')).toBeVisible()
    await button('Submit sitemap').click()
    await expect(page.getByText(/Google accepted the sitemap/)).toBeVisible()
    const report = await viewerPost('google-reports', { days: 7 })
    expect((await report.json()).reports).toMatchObject({days:7,analytics:{visitors:0},search:{clicks:0}})
    await button('Analytics').click()
    await expect(page.getByText('Page views')).toBeVisible()
    await expect(page.getByText('Average position')).toBeVisible()
    await button('Page SEO').click()
    await page.locator('#page-title').fill('CallCo test title')
    await page.locator('#focus-keywords').fill('support, contact')
    await page.locator('#og-title').fill('Test sharing')
    await page.getByLabel(/Keep this page out of search/).check()
    await save()
    const html = await (await request.get('/',{headers:{'user-agent':'Twitterbot/1.0'}})).text()
    expect(html).toContain('<title>CallCo test title')
    expect(html).toContain('content="Test sharing"')
    expect(html).toContain('content="EXAMPLE_ONLY_123456789"')
    expect(html).toContain('noindex')
    expect(html).not.toContain('GTM-TEST014')
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain('<loc>' + origin + '/</loc>')
    await button('Redirects').click()
    await button('Add redirect').click()
    await page.locator('[id^=from]').last().fill('/retired-' + viewer.username)
    await page.locator('[id^=to]').last().selectOption('/services')
    await save()
    const redirect = await request.get('/retired-' + viewer.username, options)
    expect(redirect.status()).toBe(307)
    expect(new URL(redirect.headers().location, origin).pathname).toBe('/services')
    await button('Campaign links').click()
    await button('Add campaign link').click()
    for (const [key,value] of Object.entries({slug:viewer.username,utm_source:'linkedin',utm_medium:'social',utm_campaign:'support'}))
      await page.locator('[id^=' + key + ']').last().fill(value)
    await save()
    const link = await request.get('/go/' + viewer.username + '?malicious=test', options)
    expect(link.status()).toBe(302)
    expect(link.headers().location).toBe(origin + '/services?utm_source=linkedin&utm_medium=social&utm_campaign=support')
    const lead = await request.post('/api/contact', { ...options, multipart: {
      name: 'Marketing Test', phone: '+1 202 555 0110', email: viewer.username + '@example.invalid', consent: 'true',
      requestId: randomUUID(), message:'Synthetic local test record', inquiryType:'Business services',utm_source:'linkedin',
    } })
    expect(lead.status()).toBe(200)
    expect((await lead.json()).web3formsAccessKey).toBeTruthy()
    await button('Form leads').click()
    await page.getByLabel('Search leads').fill(viewer.username)
    await page.getByRole('button',{name:/Marketing Test/}).first().click()
    await expect(page.getByRole('dialog').getByText('linkedin')).toBeVisible()
    await button('Close lead').click()
    await button('Google tools').click()
    await expect(button('Disconnect')).toBeVisible()
    page.once('dialog', d => d.accept())
    await button('Disconnect').click()
    await expect(button('Connect Google')).toBeEnabled()
    expect((await (await viewerPost('google-reports', { days: 28 })).json()).connected).toBe(false)
    for (const item of ['Google tools','Page SEO','Report access','Redirects','Analytics']) {
      await page.setViewportSize({width:1366,height:860})
      await button(item).click()
      await page.setViewportSize({width:390,height:844})
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    }
  } finally {
    await post('google-disconnect')
    await post('viewer-remove', {username:viewer.username})
    await post('logout')
  }
  expect((await viewerPost('google-reports', {days:28})).status()).toBe(401)
})
