import { expect, test, type Page } from '@playwright/test'
import { stubOfficeMap } from './office-map'

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await stubOfficeMap(page)
  await page.addInitScript(() => localStorage.setItem('callco-intro', 'seen'))
})

const campaigns = [
  ['aca', 'Affordable Care Act'],
  ['final-expense', 'Final Expense'],
  ['medicare', 'Medicare'],
  ['hospital-indemnity', 'Hospital Indemnity'],
  ['amazon-va', 'Amazon Virtual Assistant'],
  ['hr', 'Human Resources'],
] as const

async function checkExample(page: Page, id: string) {
  const article = page.locator('article#' + id)
  await expect(article).toBeFocused()
  await expect(article).toBeInViewport()
  await expect(article.locator('details')).toHaveJSProperty('open', true)
  await expect(article.getByText('For your brief')).toBeVisible()
  return article
}

for (const [id, title] of campaigns) {
  test('Home to ' + title + ' to a prefilled business enquiry', async ({ page }) => {
    await page.goto('/')
    const link = page.locator(`.campaign-list a[href="/campaigns#${id}"]`)
    const label = id === 'aca' ? 'Affordable Care Act (ACA)' : title
    await expect(link).toHaveAccessibleName(label)
    await link.click()
    await expect(page).toHaveURL('/campaigns#' + id)
    const article = await checkExample(page, id)
    await article.getByRole('link', { name: 'Ask about ' + label, exact: true }).click()
    await expect(page).toHaveURL(url =>
      url.pathname === '/contact' && url.searchParams.get('campaign') === title && url.hash === '#inquiry',
    )
    const form = page.getByRole('form', { name: 'Contact form' })
    await expect(form.getByLabel('Inquiry Type')).toHaveValue('Campaigns')
    await expect(form.getByLabel('Message')).toHaveValue(new RegExp(title))
    await page.goBack()
    await expect(page).toHaveURL('/campaigns#' + id)
    await expect(page.locator('article#' + id + ' details')).toHaveJSProperty('open', true)
  })
}

test('direct campaign links respect matching filters and clear only conflicting filters', async ({ page }) => {
  await page.goto('/campaigns#medicare')
  const article = await checkExample(page, 'medicare')
  const summary = article.locator('summary')
  await summary.focus()
  await page.keyboard.press('Enter')
  await expect(article.locator('details')).toHaveJSProperty('open', false)
  await expect(article.getByRole('link')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(article.locator('details')).toHaveJSProperty('open', true)

  const search = page.getByRole('searchbox')
  const healthcare = page.getByRole('button', { name: 'Healthcare' })
  await healthcare.click()
  await search.fill('medicare')
  await page.evaluate(() => { location.hash = 'aca' })
  await checkExample(page, 'aca')
  await expect(healthcare).toHaveAttribute('aria-pressed', 'true')
  await expect(search).toHaveValue('')
  await expect(page.getByText('2 campaigns found')).toBeVisible()

  await search.fill('expense')
  await expect(page.getByText('0 campaigns found')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ask about another campaign' })).toHaveAttribute('href', '/contact')
  await page.evaluate(() => { location.hash = 'final-expense' })
  await checkExample(page, 'final-expense')
  await expect(search).toHaveValue('expense')
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('1 campaign found')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toBeFocused()
  await expect(page.getByText('6 campaigns found')).toBeVisible()
})

test('service index reaches numbered examples and retains the three enquiry values', async ({ page }) => {
  await page.goto('/services')
  const index = page.getByRole('navigation', { name: 'On this page' })
  for (const [number, title] of ['Customer Engagement', 'Outbound Outreach', 'Business Process Outsourcing'].entries()) {
    await index.getByRole('link', { name: title }).click()
    const article = page.locator('#service-' + number)
    await expect(article.getByRole('heading', { level: 2 })).toHaveText(title)
    await expect(article.getByRole('heading', { name: /^Example/i })).toBeVisible()
    await expect(article.getByRole('link')).toHaveAttribute('href', '/contact?' + new URLSearchParams({ service: title }) + '#inquiry')
    await expect(article).toBeInViewport()
  }
  await expect(page.locator('#brief ul > li')).toHaveCount(4)
})
