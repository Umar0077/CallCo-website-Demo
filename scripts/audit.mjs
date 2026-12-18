import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('.local', { recursive: true })
const base = process.env.BASE_URL || 'http://127.0.0.1:3080'
const browser = await chromium.launch()
const context = await browser.newContext({ reducedMotion: 'reduce' })
try {
  const page = await context.newPage()
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.type(), m.text().slice(0, 190))
  })
  page.on('pageerror', (e) => console.error(e.message))
  for (const route of process.argv.length > 2
    ? process.argv.slice(2)
    : ['', 'about', 'services', 'campaigns', 'careers', 'contact', 'privacy', 'terms']) {
    await page.setViewportSize({ width: 1440, height: 900 })
    const response = await page.goto(base + '/' + route, { timeout: 60000 })
    console.log(route || 'home', response.status(), await page.title())
    await page.waitForTimeout(350)
    if (response.status() !== 200) continue
    await page.evaluate(() => document.querySelectorAll('img').forEach((el) => (el.loading = 'eager')))
    await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {})
    if (!process.env.SKIP_AXE) {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      for (const v of violations)
        console.log(
          v.id,
          v.nodes.length,
          v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary?.slice(0, 184)]),
        )
    }
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width > 1000 ? 900 : 844 })
      const dims = await page.evaluate(() => ({
        width: document.body.scrollWidth,
        extra: [...document.querySelectorAll('main *,footer *')]
          .filter(
            (e) =>
              e.getBoundingClientRect().right > innerWidth + 1 &&
              e.clientWidth > 0 &&
              !e.closest('.photos,.hero,.signal,.service-visual,.role-cats'),
          )
          .map((e) => e.tagName + '.' + e.className)
          .slice(0, 6),
      }))
      if (dims.width > width) console.log('OVERFLOW', width, dims)
      if ([1440, 390].includes(width)) {
        const img = await page.screenshot({ fullPage: true, animations: 'disabled', timeout: 18000 })
        await sharp(img)
          .resize(width === 1440 ? 560 : 260)
          .png()
          .toFile('.local/' + (route || 'home') + width + '.png')
      }
    }
  }
} finally {
  await browser.close()
}
