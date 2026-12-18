// Measure real browser wheel events and pointer movement on a local production build.
// Frame intervals include time the headless browser spent waiting on the host.
import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:3082/')
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw Error('Use a localhost build.')
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
  await page.goto(base.href)
  await page.waitForTimeout(3500)
  const metrics = async () =>
    Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const results = {
    renderer: await page
      .locator('.core')
      .evaluate((el) => (el.querySelector('canvas') ? 'WebGL' : 'poster')),
  }
  async function sample(name, work) {
    const initial = await metrics()
    await page.evaluate(() => {
      const frames = []
      let handle
      const tick = (t) => {
        frames.push([t, scrollY])
        handle = requestAnimationFrame(tick)
      }
      tick(performance.now())
      window.stopSampling = () => {
        cancelAnimationFrame(handle)
        return frames
      }
    })
    await work()
    const frames = await page.evaluate(() => window.stopSampling())
    const after = await metrics()
    const intervals = frames
      .slice(1)
      .map(([time], i) => time - frames[i][0])
      .filter((t) => t > 0)
      .sort((a, b) => a - b)
    const result = {
      frames: frames.length,
      ms: Math.round(frames.at(-1)[0] - frames[0][0]),
      medianMs: Math.round(intervals[Math.floor(0.5 * intervals.length)]),
      p95Ms: Math.round(intervals[Math.floor(0.95 * intervals.length)]),
      over50ms: intervals.filter((d) => d > 50.5).length,
      layouts: after.LayoutCount - initial.LayoutCount,
      styleRecalculations: after.RecalcStyleCount - initial.RecalcStyleCount,
      scriptMs: Math.round((after.ScriptDuration - initial.ScriptDuration) * 1000),
      scrollDistance: Math.round(frames.at(-1)[1] - frames[0][1]),
    }
    results[name] = result
    console.log(name, result)
  }
  const hover = async (selector) => {
    const r = await page.locator(selector).first().boundingBox()
    await page.mouse.move(r.x + 12, r.y + r.height / 2)
    await page
      .locator(selector)
      .first()
      .evaluate((el) => {
        if (!el.matches(':hover')) throw Error('Pointer missed the intended area')
      })
    await sample(selector, async () => {
      for (let i = 0; i < 32; i++) {
        await page.mouse.move(
          r.x + 12 + ((r.width - 24) * i) / 31,
          r.y + r.height * (0.5 + 0.21 * Math.sin(i / 5)),
        )
      }
      await page.waitForTimeout(300)
    })
  }
  const wheel = async () => {
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 67)
      await page.waitForTimeout(20)
    }
    await page.waitForTimeout(650)
  }
  await hover('.hero .action')
  await page.mouse.move(475, 370)
  await sample('hero scroll', wheel)
  async function inspect(selector) {
    // Finish any wheel inertia before repositioning to a specific card.
    await page.waitForFunction(() => !document.documentElement.classList.contains('lenis-scrolling'))
    // Lenis ignores a synthetic jump on the same frame as its last wheel event.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await page
      .locator(selector)
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForTimeout(750)
    await hover(selector)
  }
  await inspect('[data-tilt]')
  await sample('services scroll', wheel)
  await inspect('.campaign-preview li a')
  await inspect('.process li:nth-child(2)')
  await inspect('.reasons article')
  await inspect('.recruit .action')
  await inspect('.photos button')
  await inspect('.bar > nav a[href="/careers"]')
  await page.goto(new URL('/careers', base).href)
  await page.waitForTimeout(1700)
  await hover('.career-portrait')
  await sample('careers scroll', wheel)
  results.errors = errors
  await mkdir('.local', { recursive: true })
  await writeFile(
    '.local/' + (process.argv[2] === 'before' ? 'before' : 'after') + '-motion.json',
    JSON.stringify(results, null, 2),
  )
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
