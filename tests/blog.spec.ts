import { expect, test } from '@playwright/test'
import { posts } from '../content/defaults'

const featured = posts[0]
const pathOf = (post: (typeof posts)[number]) => '/blog/' + post.slug

test('article filters and summary search include the featured story and clear independently', async ({ page }) => {
  await page.goto('/blog')
  const library = page.getByRole('region', { name: 'Article library' })
  const titles = library.locator('li h3')
  const search = library.getByRole('searchbox', { name: 'Search articles' })
  const browse = posts.slice(1).map((post) => post.title)
  await expect(titles).toHaveText(browse)

  const topic = library.getByRole('button', { name: featured.category, exact: true })
  await topic.click()
  await expect(topic).toHaveAttribute('aria-pressed', 'true')
  const category = posts.filter((post) => post.category === featured.category)
  await expect(titles).toHaveText(category.map((post) => post.title))

  await search.fill(featured.summary.toUpperCase())
  await expect(titles).toHaveText([featured.title])
  await library.getByRole('button', { name: 'Clear search' }).click()
  await expect(search).toBeFocused()
  await expect(titles).toHaveText(category.map((post) => post.title))

  const other = posts.find((post) => post.category !== featured.category)!
  await search.fill(other.summary)
  await expect(library.getByRole('heading', { name: 'No matching articles' })).toBeVisible()
  await library.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toHaveValue('')
  await expect(library.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(titles).toHaveText(browse)

  await search.fill(other.summary)
  await expect(titles).toHaveText([other.title])
  await library.getByRole('link').click()
  await expect(page).toHaveURL(pathOf(other))
  await expect(page.getByRole('heading', { level: 1 })).toContainText(other.title)
})

test('the featured story links to its sections, another article and the blog index', async ({ page }) => {
  await page.goto('/blog')
  const blog = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Blog' })
  await expect(blog).toHaveAttribute('aria-current', 'page')
  await page.getByRole('link', { name: 'Read article', exact: true }).click()
  await expect(page).toHaveURL(pathOf(featured))
  await expect(blog).toHaveAttribute('aria-current', 'location')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(featured.title)

  const contents = page.getByRole('navigation', { name: 'In this article' })
  await expect(contents).toHaveCount(1)
  const anchors = contents.getByRole('link')
  await expect(anchors).toHaveCount(4)
  for (const [index, section] of featured.sections.entries()) {
    const hash = '#section-' + (index + 1)
    await expect(anchors.nth(index)).toHaveAttribute('href', hash)
    await expect(page.locator(hash)).toContainText(section.heading)
  }
  await anchors.nth(1).click()
  await expect(page).toHaveURL(pathOf(featured) + '#section-2')

  const related = page.getByRole('region', { name: 'Related articles' }).getByRole('link')
  await expect(related.first()).toBeVisible()
  const links = await related.evaluateAll((items) => items.map((item) => item.getAttribute('href')))
  const others = posts.filter((post) => post !== featured)
  for (const href of links) expect(others.map(pathOf)).toContain(href)
  const next = others.find((post) => pathOf(post) === links[0])!
  await related.first().click()
  await expect(page).toHaveURL(pathOf(next))
  await expect(page.getByRole('heading', { level: 1 })).toContainText(next.title)
  await expect(blog).toHaveAttribute('aria-current', 'location')
  const back = page.getByRole('link', { name: 'All articles', exact: true })
  await expect(back).toHaveAttribute('href', '/blog')
  await back.click()
  await expect(page).toHaveURL('/blog')
  await expect(blog).toHaveAttribute('aria-current', 'page')
})

test('an unknown article returns 404', async ({ request }) => {
  expect((await request.get('/blog/this-article-does-not-exist')).status()).toBe(404)
})

test('blog artwork responds to pointer movement and both motion preferences', async ({ page }) => {
  await page.goto('/blog')
  const art = page.locator('main [data-cover]').first()
  await art.scrollIntoViewIfNeeded()
  const loops = () => art.evaluate(el => el.getAnimations({ subtree: true })
    .filter(a => a.effect?.getTiming().iterations === Infinity && a.playState === 'running').length)
  await expect.poll(loops).toBe(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(loops).toBeGreaterThan(0)
  await expect(page.locator('html')).toHaveClass(/lenis/)
  await art.hover({ position: { x: 60, y: 80 } })
  await expect.poll(() => art.evaluate(el => el.style.transform)).toContain('rotateX')
  await page.getByRole('button', { name: 'Pause motion' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-paused', '')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(loops).toBe(0)
})

test('mobile menu opens Blog and readers can jump to a section on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 736 })
  await page.goto('/services')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Blog' }).click()
  await expect(page).toHaveURL('/blog')
  await page.getByRole('link', { name: 'Read article', exact: true }).click()
  const contents = page.getByRole('navigation', { name: 'In this article' })
  const toggle = contents.getByRole('button')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  const jump = contents.getByRole('link').nth(2)
  await jump.click()
  await expect(jump).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('#section-3')).toBeInViewport()
})
