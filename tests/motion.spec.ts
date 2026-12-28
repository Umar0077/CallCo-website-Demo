import { expect, test, type Locator } from '@playwright/test'

test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } })

test('the new wordmark fits the navigation and live waves respect motion settings', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('callco-intro', 'seen')
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 })
    Object.defineProperty(navigator, 'deviceMemory', { value: 8 })
  })
  await page.goto('/')
  const logo = page.locator('.brand-mark svg[aria-label="CallCo by Bali Tech"]')
  await expect(logo).toHaveCount(3)
  await expect(page.locator('.brand-mark img, .brand-mark image')).toHaveCount(0)
  const headerLogo = page.locator('.bar > .brand .brand-mark')
  await expect(headerLogo).toHaveCSS('filter', 'none')
  for (const width of [1440, 981, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const bar = await page.locator('.bar-glass').boundingBox()
    const mark = await headerLogo.locator('svg').boundingBox()
    const neighbor = await page.locator(width > 980 ? '.bar > nav' : '.bar > .action').boundingBox()
    expect(mark!.width).toBeGreaterThanOrEqual(116)
    expect(mark!.y).toBeGreaterThan(bar!.y)
    expect(mark!.y + mark!.height).toBeLessThan(bar!.y + bar!.height)
    expect(mark!.x + mark!.width).toBeLessThan(neighbor!.x)
  }
  const wave = page.locator('.voice-wave')
  await expect(wave).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(wave).toBeHidden()
  await expect(page.locator('.hero > .signal')).toBeVisible()
  await expect(page.locator('.spin-headset')).toBeHidden()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(wave).toBeVisible()
  await page.getByLabel('Pause motion').click()
  await expect(wave).toBeHidden()
})

test('hover keeps the CTA and tilt container stable, and a page change resets scroll', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
  await page.goto('/')
  const button = page.locator('.hero .action').first()
  const label = button.locator('span')
  const bounds = await button.boundingBox()
  await expect.poll(async () => {
    await button.hover({ position: { x: 12, y: 22 } })
    return label.evaluate((el) => el.style.transform)
  }).toContain('translate3d')
  expect(await button.boundingBox()).toEqual(bounds)
  await page.mouse.wheel(0, 250)
  await expect(page.locator('.bar')).toHaveClass(/compact/)
  await expect.poll(() => label.evaluate((el) => el.style.transform)).toBe('')
  const position = () => page.evaluate(() => scrollY)
  const afterWheel = await position()
  expect(afterWheel).toBeGreaterThan(0)
  await page.mouse.wheel(0, 10)
  await expect.poll(position).toBeGreaterThan(afterWheel)
  const card = page.locator('[data-tilt]').first()
  await card.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.waitForTimeout(500)
  const box = await card.boundingBox()
  await card.hover({ position: { x: 52, y: 80 } })
  await expect.poll(() => card.locator('a').evaluate((el) => el.style.transform)).toContain('rotateX')
  expect(await card.boundingBox()).toEqual(box)
  await page.mouse.move(3, 3)
  await expect.poll(() => card.locator('a').evaluate((el) => el.style.transform)).toBe('')
  await page.getByRole('navigation', { name: 'Primary' }).getByText('About').click()
  await expect(page).toHaveURL(/about$/)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.follower')).toHaveCSS('opacity', '0')
})

test('mobile swiping across the hero keeps the lightweight scene', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
  await page.goto('/')
  const core = page.locator('.core')
  await expect(core).toHaveAttribute('data-renderer', 'poster')
  await page
    .locator('.hero')
    .dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 180, clientY: 600 })
  await page.mouse.wheel(0, 260)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await expect(core.locator('canvas')).toHaveCount(0)
  await expect(core.locator('img')).toBeVisible()
})

test('campaign hover, callback and service artwork respect motion preferences', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
  await page.goto('/')
  await expect(page.locator('.hero .motion-toggle')).toHaveCount(0)
  const row = page.locator('.campaign-preview li a').first()
  await row.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  await row.hover()
  const tint = () => row.evaluate((el) => Number(getComputedStyle(el, '::before').opacity))
  await expect.poll(tint).toBe(1)
  await page.mouse.move(1, 1)
  await expect.poll(tint).toBe(0)
  const step = page.getByRole('button', { name: /Confirm the details/ })
  await step.click()
  await expect(step).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#conversation').getByText(/Yes, that works/)).toBeVisible()
  await page.goto('/services')
  const backdrop = page.locator('.service-intro > svg')
  await expect.poll(() => backdrop.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0)
  const service = page.locator('.service-list article').last()
  await service.locator('.service-visual').hover()
  await expect
    .poll(() =>
      service.locator('.service-art').evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a),
    )
    .toBeGreaterThan(1.02)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => backdrop.evaluate((el) => el.getAnimations().length)).toBe(0)
  await expect(service.locator('.service-art')).toHaveCSS('transform', 'none')
})

// Sample the rendered properties. A running timeline alone could be a
// scroll reveal or an animation that never changes the visible illustration.
function serviceFrame(art: Locator) {
  return art.evaluateAll(elements => elements.flatMap(el =>
    el.getAnimations({ subtree: true }).flatMap(({ effect, playState }) => {
      if (playState !== 'running' || effect?.getTiming().iterations !== Infinity) return []
      if (!(effect instanceof KeyframeEffect) || !effect.target) return []
      const s = getComputedStyle(effect.target)
      return [s.transform, s.translate, s.scale, s.rotate, s.opacity, s.offsetDistance, s.strokeDashoffset]
    }),
  ))
}

test('Campaigns signals orbit without hover and rest during scroll, offscreen and with reduced motion', async ({ page }) => {
  await page.goto('/campaigns')
  const art = page.locator('.campaign-art')
  const signal = art.locator('.campaign-signal').first()
  const position = () => signal.evaluate(el => {
    const { e, f } = (el as SVGGraphicsElement).getCTM()!
    return { x: e, y: f }
  })
  await expect(art).toBeInViewport()
  await expect.poll(() => serviceFrame(art)).not.toEqual([])
  const start = await position()
  await expect.poll(async () => {
    const next = await position()
    return Math.hypot(next.x - start.x, next.y - start.y)
  }).toBeGreaterThan(5)

  await page.locator('footer').evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  await expect(art).not.toBeInViewport()
  await expect.poll(() => serviceFrame(art)).toEqual([])
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(() => serviceFrame(art)).not.toEqual([])

  // Sample inside the scroll event so slow test runners don't miss the short pause.
  const paused = await art.evaluate(el => new Promise<boolean>(resolve => {
    window.addEventListener('scroll', () => {
      const loops = el.getAnimations({ subtree: true }).filter(a => a.effect?.getTiming().iterations === Infinity)
      resolve(loops.length > 0 && loops.every(a => a.playState === 'paused'))
    }, { once: true })
    window.scrollBy({ top: 40, behavior: 'instant' })
  }))
  expect(paused).toBe(true)
  await expect.poll(() => serviceFrame(art)).not.toEqual([])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => serviceFrame(art)).toEqual([])
  await expect(art).toBeVisible()
})

test('Services allows repeated native wheel input and reversal over artwork and navigation', async ({ page }) => {
  await page.goto('/services')
  const art = page.locator('#service-1 .service-art')
  const index = page.getByRole('navigation', { name: 'On this page' })
  await art.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await expect(index.locator('a[aria-current]')).toHaveAttribute('href', '#service-1')
  await expect.poll(() => serviceFrame(art)).not.toEqual([])

  // Inspect actual wheel events after dispatch, including listeners registered on window.
  const wheels = await page.evaluateHandle(() => {
    const events: WheelEvent[] = []
    window.addEventListener('wheel', event => events.push(event), { capture: true, passive: true })
    return events
  })
  const position = () => page.evaluate(() => scrollY)
  for (const target of [art, index]) {
    await target.hover()
    const start = await position()
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 120)
    await expect.poll(position).toBeGreaterThan(start + 180)
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -120)
    await expect.poll(position).toBeLessThan(start + 90)
  }
  expect(await wheels.evaluate(events => events.length)).toBeGreaterThan(0)
  expect(await wheels.evaluate(events => events.some(event => event.defaultPrevented))).toBe(false)
  await expect(art).toBeInViewport()
  await expect.poll(() => serviceFrame(art)).not.toEqual([])
  const frame = await serviceFrame(art)
  await expect.poll(async () => {
    const next = await serviceFrame(art)
    return next.length === frame.length && next.some((value, i) => value !== frame[i])
  }).toBe(true)
  await index.getByRole('link').last().click()
  await expect(index.locator('a[aria-current]')).toHaveAttribute('href', '#service-2')
})

test('services hero animates without hover and the index follows scrolling', async ({ page }) => {
  await page.goto('/services')
  const hero = page.locator('.service-intro')
  const waveform = hero.locator('div svg[viewBox="0 0 560 100"]')
  await expect(hero.getByRole('link', { name: 'Talk to our team' })).toHaveAttribute('href', '/contact#inquiry')
  await expect.poll(() => serviceFrame(waveform)).not.toEqual([])
  const before = await serviceFrame(waveform)
  await expect.poll(() => serviceFrame(waveform)).not.toEqual(before)

  const selected = page.locator('.service-list nav a[aria-current="location"]')
  for (const index of [1, 2, 0]) {
    const id = '#service-' + index
    await page.locator(id).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await expect(selected).toHaveAttribute('href', id)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await hero.scrollIntoViewIfNeeded()
  await expect.poll(() => serviceFrame(hero)).toEqual([])
})

for (const route of ['/', '/services']) {
  test.describe(`idle service illustrations on ${route}`, () => {
    if (route === '/') test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

    test('each illustration moves without hover and respects visibility and motion preferences', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
      await page.goto(route)
      const art = page.locator('[data-service] .service-art')
      const center = (item: Locator) => item.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
      await expect(art).toHaveCount(3)
      for (const item of await art.all()) {
        await center(item)
        await expect(item).toBeInViewport()
        await expect(page.locator('[data-service]:hover')).toHaveCount(0)
        await expect.poll(() => serviceFrame(item)).not.toEqual([])
        const before = await serviceFrame(item)
        await expect.poll(async () => {
          const after = await serviceFrame(item)
          return after.length === before.length && after.some((value, i) => value !== before[i])
        }).toBe(true)
      }

      const toggle = page.getByRole('button', { name: 'Pause motion' })
      await center(toggle)
      await expect(art.last()).not.toBeInViewport()
      await expect.poll(() => serviceFrame(art)).toEqual([])
      await center(art.first())
      await expect.poll(() => serviceFrame(art.first())).not.toEqual([])
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(() => serviceFrame(art)).toEqual([])
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect.poll(() => serviceFrame(art.first())).not.toEqual([])
      await toggle.click()
      await expect(page.locator('html')).toHaveAttribute('data-paused', '')
      await center(art.first())
      await expect.poll(() => serviceFrame(art)).toEqual([])
    })
  })
}

test('the lower homepage keeps its controls stable while the artwork responds', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
  await page.goto('/')
  const cta = page.locator('.team-break .action')
  await cta.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
  const before = await cta.boundingBox()
  await cta.hover()
  const mic = page.locator('.break-visual > svg').last()
  await expect.poll(() => mic.evaluate(el => getComputedStyle(el).transform)).not.toBe('none')
  await expect(cta).toHaveAttribute('href', '/about#life-at-callco')
  expect(await cta.boundingBox()).toEqual(before)
  await expect(page.locator('.closer .action')).toHaveAttribute('href', '/contact')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => mic.evaluate(el => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(.001)
})

test('glass highlight tracks desktop links and the mobile menu switches back', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Primary' })
  const lens = nav.locator('.nav-lens')
  const onLink = (name: string) =>
    expect
      .poll(async () => {
        const box = await nav.getByRole('link', { name, exact: true }).boundingBox()
        const chip = await lens.boundingBox()
        if (!box || !chip) return Infinity
        return Math.abs(box.x + box.width / 2 - chip.x - chip.width / 2)
      })
      .toBeLessThan(2)
  await onLink('Home')
  await nav.getByText('Careers').hover()
  await onLink('Careers')
  await page.mouse.move(10, 260)
  await onLink('Home')
  await nav.getByText('Careers').click()
  await expect(page).toHaveURL(/careers$/)
  await page.mouse.move(10, 260)
  await onLink('Careers')
  await page.setViewportSize({ width: 390, height: 844 })
  const toggle = page.getByRole('button', { name: 'Open menu' })
  await toggle.click()
  await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible()
  await page.getByRole('button', { name: 'Close menu' }).click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: 3840, height: 2160 })
  await onLink('Careers')
})
