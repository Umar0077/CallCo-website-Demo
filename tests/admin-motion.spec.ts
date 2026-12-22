import { readFileSync } from 'node:fs'
import { expect, test, type Locator } from '@playwright/test'

test.use({ trace: 'off', reducedMotion: 'no-preference' })

test.beforeEach(({ baseURL }) => {
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname))
    throw new Error('Use an isolated local test server.')
})

// Count continuous motion separately from one-time entrance effects.
function hasLoop(background: Locator) {
  return background.evaluateAll(elements => elements.some(element =>
    element.getAnimations({ subtree: true }).some(animation =>
      animation.playState === 'running' && animation.effect?.getTiming().iterations === Infinity,
    ),
  ))
}

test('login artwork respects reduced motion without a playback button', async ({ page }) => {
  await page.goto('/admin/login')
  const art = page.locator('.a-login .a-art')
  await expect(art).toBeVisible()
  await expect(page.getByRole('button', { name: /pause|play/i, includeHidden: true })).toHaveCount(0)
  await expect.poll(() => hasLoop(art)).toBe(true)

  const signIn = page.locator('.a-login .a-btn.primary')
  await expect(signIn).toHaveAccessibleName('Sign in')
  await signIn.hover()
  await expect(signIn.locator('svg')).not.toHaveCSS('transform', 'none')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => hasLoop(art)).toBe(false)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password')
  await signIn.click({ trial: true })
})

test('dashboard motion leaves the editor and mobile navigation usable', async ({ page, baseURL }) => {
  const credentials = process.env.CALLCO_ADMIN_TEST_FILE
  test.skip(!credentials, 'Set CALLCO_ADMIN_TEST_FILE to the generated test account file.')
  const password = readFileSync(credentials!, 'utf8').match(/^Password: (\S+)$/m)?.[1]
  if (!password) throw new Error('Invalid generated test account file.')
  const options = { headers: { origin: new URL(baseURL!).origin }, maxRedirects: 0 }
  const login = await page.request.post('/api/admin/login', {
    ...options, data: { username: 'admin', password },
  })
  expect(login.status()).toBe(200)
  try {
    await page.goto('/admin')
    const ambient = page.locator('.a-dashboard .a-ambient')
    await expect(ambient).toBeVisible()
    await expect.poll(() => hasLoop(ambient)).toBe(true)
    await page.getByRole('button', { name: 'New article' }).click()
    await expect(page.getByRole('heading', { name: 'New article' })).toBeVisible()

    const socials = page.getByRole('button', { name: 'Social links' })
    await socials.press('Enter')
    await expect(socials).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { name: 'Social links' })).toBeVisible()
    await expect.poll(() => hasLoop(ambient)).toBe(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(() => hasLoop(ambient)).toBe(false)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Open menu' }).click()
    const drawer = page.getByRole('dialog', { name: 'Menu' })
    await drawer.getByRole('button', { name: 'Overview' }).click()
    await expect(drawer).toBeHidden()
    await expect(page.getByRole('heading', { name: /Website overview/ })).toBeVisible()
  } finally {
    const logout = await page.request.post('/api/admin/logout', { ...options, data: {} })
    expect(logout.status()).toBe(200)
  }
})
