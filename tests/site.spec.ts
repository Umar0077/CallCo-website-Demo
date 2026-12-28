import { test, expect } from '@playwright/test'
import data from '../content/site.json'
import { posts } from '../content/defaults'
import { stubOfficeMap } from './office-map'

const pages = [
  '/', '/about', '/services', '/campaigns', '/careers', '/blog',
  ...posts.map((post) => '/blog/' + post.slug),
  '/contact', '/privacy', '/terms',
]
test('site routes, responsive layouts, metadata, contact links and visual fallbacks', async ({
  page,
  request,
}) => {
  test.setTimeout(120000)
  const errors: string[] = [],
    titles = new Set()
  const hashes = new Set<string>(),
    ids = new Set<string>()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 150))
  })
  for (const path of pages) {
    if (path === '/contact') await stubOfficeMap(page)
    const r = await page.goto(path)
    expect(r?.status()).toBe(200)
    expect(r?.headers()['x-content-type-options']).toBe('nosniff')
    await expect(page.locator('h1')).toHaveCount(1)
    const article = posts.find((post) => path === '/blog/' + post.slug)
    if (article) await expect(page.locator('h1')).toContainText(article.title)
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /.{30}/)
    const canonical = await page.locator('link[rel=canonical]').getAttribute('href')
    expect(new URL(canonical!).pathname).toBe(path)
    titles.add(await page.title())
    const links = await page.locator('a').evaluateAll((ls) => ls.map((a) => a.getAttribute('href')!))
    for (const id of await page.locator('[id]').evaluateAll((nodes) => nodes.map((n) => n.id)))
      ids.add(path + '#' + id)
    for (const href of links.filter((l) => l.startsWith('/') || l.startsWith('#'))) {
      const u = new URL(href, page.url())
      expect(pages).toContain(u.pathname)
      if (u.hash) hashes.add(u.pathname + u.hash)
    }
    expect(links).toEqual(
      expect.arrayContaining([
        ...Object.values(data.socials),
        'mailto:' + data.email,
        'https://wa.me/923392014408',
      ]),
    )
    if (path === '/contact') {
      expect(links).toContain('tel:+923392014408')
      for (const phone of data.phones.slice(1)) expect(links).not.toContain('tel:' + phone.replaceAll(' ', ''))
      const map = page.locator('iframe[title^="Google map"]')
      await expect(page.getByRole('button', { name: 'Load Google Maps' })).toHaveCount(0)
      await expect(map).toHaveAttribute(
        'src',
        `https://www.google.com/maps?q=${encodeURIComponent(data.map)}&z=17&output=embed`,
      )
      await map.scrollIntoViewIfNeeded()
      await expect(map.contentFrame().getByText('Map test')).toBeVisible()
      await expect(map).not.toBeFocused()
      await expect(page.getByRole('link', { name: 'Open in Maps' })).toHaveAttribute(
        'href',
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.map)}`,
      )
    }
    if (path === '/') {
      await expect(page.locator('.intro')).toBeHidden()
      await expect(page.locator('.core canvas')).toHaveCount(0)
      await expect(page.locator('.core img')).toBeVisible()
    }
    for (const width of [1920, 1440, 1024, 768, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
          message: path + ' at ' + width,
          timeout: 2000,
        })
        .toBeLessThanOrEqual(width)
    }
  }
  expect(titles.size).toBe(pages.length)
  expect([...hashes].filter((h) => !ids.has(h))).toEqual([])
  expect(errors).toEqual([])
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.ok()).toBeTruthy()
  const locations = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
  expect(locations.map(([, href]) => new URL(href).pathname).sort()).toEqual([...pages].sort())
  expect((await request.get('/robots.txt')).ok()).toBeTruthy()
})
test('wide desktop hero and cards grow with the navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1905, height: 911 })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const header = (await page.locator('header.bar').boundingBox())!
  for (const selector of ['.hero-inner', '.service-tiles']) {
    const region = (await page.locator(selector).boundingBox())!
    expect(region.width).toBeGreaterThan(header.width * .93)
    expect(region.x).toBeGreaterThanOrEqual(header.x)
  }
  const headline = page.locator('.hero h1')
  expect(await headline.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(85)
  const actions = (await page.locator('.hero .actions').boundingBox())!
  expect(actions.y + actions.height).toBeLessThan(911)
})

test('mobile navigation, campaign filters, search and inquiry context', async ({ page }) => {
  await stubOfficeMap(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Open menu' })
  await toggle.click()
  await expect(page.locator('dialog[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await toggle.click()
  await page.getByRole('dialog').getByText('Campaigns').click()
  await expect(page).toHaveURL(/campaigns$/)
  await page.getByRole('button', { name: 'Healthcare' }).click()
  await expect(page.locator('.campaign-list li')).toHaveCount(2)
  const search = page.getByRole('searchbox')
  await search.fill('none')
  await page.getByText('Clear filters').click()
  await expect(page.locator('.campaign-list li')).toHaveCount(6)
  await search.fill('medicare')
  await page.locator('.campaign-list a').click()
  await expect(page.locator('select[name=inquiryType]')).toHaveValue('Campaigns')
  await expect(page.locator('textarea')).toHaveValue(/Medicare/)
})
test('career preferences persist, can be cleared and prefill the application', async ({ page }) => {
  await page.goto('/careers')
  await page.getByRole('searchbox').fill('ACA')
  await page.getByRole('button', { name: 'Save ACA Agent' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Saved' }).click()
  await expect(page.locator('.role')).toHaveCount(1)
  await page.getByRole('link', { name: 'Register interest in ACA Agent' }).click()
  await expect(page.locator('[name=position]')).toHaveValue('ACA Agent')
  await page.locator('[name=position]').selectOption('General interest')
  await page.getByRole('link', { name: 'Register interest in ACA Agent' }).click()
  await expect(page.locator('[name=position]')).toHaveValue('ACA Agent')
  await page.getByText('Hold to clear saved roles').focus()
  await page.keyboard.down('Space')
  await page.waitForTimeout(1250)
  await page.keyboard.up('Space')
  await expect(page.locator('.role')).toHaveCount(0)
  await page.locator('summary').first().click()
  await expect(page.locator('details[open]')).toHaveCount(1)
})
test('callback steps work with a keyboard and the team links lead to the original reels', async ({ page }) => {
  await page.goto('/')
  const controls = page.getByRole('group', { name: 'Conversation steps' })
  const transcript = page.locator('#conversation')
  await expect(transcript).toContainText('I’m at work')
  const next = page.getByRole('button', { name: 'Next step' })
  await next.press('Enter')
  await expect(controls.getByRole('button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(transcript.getByText(/Yes, that works/)).toBeVisible()
  await next.press('Space')
  await expect(transcript.getByText(/Follow-up team to call/)).toBeVisible()
  await page.getByRole('button', { name: 'Start again' }).click()
  await expect(transcript.getByText(/I’m at work/)).toBeVisible()
  await page.getByRole('link', { name: 'Life at CallCo', exact: true }).click()
  const life = page.locator('#life-at-callco')
  await expect(life).toBeInViewport()
  const links = life.locator('a[target="_blank"]')
  await expect(links).toHaveCount(3)
  expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')))).toEqual([
    'https://www.instagram.com/callcobpo/reel/DhLhUPOt3US/',
    'https://www.instagram.com/callcobpo/reel/Dg-7dsnianI/',
    'https://www.facebook.com/reel/2293602557868473/',
  ])
  await expect(life.locator('iframe,video')).toHaveCount(0)
})

test('unrecognised enquiry subjects cannot become submitted content', async ({ page }) => {
  await stubOfficeMap(page)
  await page.goto('/contact?service=Unknown&campaign=Unknown')
  await expect(page.locator('[name=inquiryType]')).toHaveValue('General inquiry')
  await expect(page.locator('[name=message]')).toHaveValue('')
  await expect(page.getByText('Example brief')).toBeVisible()
})

test('adaptive renderer, motion switch and scroll cue', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.intro')).toBeHidden()
  async function checkRenderer() {
    const core = page.locator('.core')
    await expect(core).toHaveAttribute('data-renderer', /^(webgl|poster)$/)
    if ((await core.getAttribute('data-renderer')) === 'webgl') {
      await expect(core.locator('canvas')).toBeVisible()
      await expect(core.locator('img')).toBeHidden()
    } else {
      await expect(core.locator('canvas')).toHaveCount(0)
      await expect(core.locator('img')).toBeVisible()
      await expect
        .poll(() => core.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0)
    }
  }
  await checkRenderer()
  await page.mouse.move(980, 370)
  await expect(page.locator('.hero .motion-toggle')).toHaveCount(0)
  await page.locator('footer').getByLabel('Pause motion').click()
  await expect(page.locator('html')).toHaveAttribute('data-paused', '')
  await expect(page.locator('.core canvas')).toHaveCount(0)
  await page.reload()
  await expect(page.getByLabel('Play motion')).toBeVisible()
  await expect(page.locator('.intro')).toBeHidden()
  await page.getByLabel('Play motion').click()
  await page.getByLabel('Back to top').click()
  await expect(page.locator('.hero')).toBeInViewport()
  await checkRenderer()
  await page.locator('.scroll').click()
  await expect(page.locator('#about')).toBeInViewport()
})

test('touch layout with WebGL unavailable, callback steps and service deep link', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    localStorage.setItem('callco-intro', 'seen')
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, name: string, options: unknown) {
        return name === 'webgl2' ? null : Reflect.apply(original, this, [name, options])
      },
    })
  })
  await page.goto('/')
  await page.locator('.hero').dispatchEvent('pointerdown', { pointerType: 'touch' })
  await expect(page.locator('.core img')).toBeVisible()
  await page.getByRole('button', { name: /Internal note/ }).click()
  await expect(page.locator('#conversation').getByText(/Follow-up team to call/)).toBeVisible()
  await page.locator('.service-tiles a').nth(1).click()
  await expect(page).toHaveURL(/services#service-1$/)
  await expect(page.locator('#service-1')).toBeInViewport()
})
