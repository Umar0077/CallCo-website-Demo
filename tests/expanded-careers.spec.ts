import { test, expect } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import site from '../content/site.json'
import { MAX_RESUME_BYTES } from '../shared/forms'

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' })
test.beforeEach(async ({ context }) => {
  // Never allow an application or a notification to escape the test fixtures.
  await context.route('**/api/apply', route => route.abort())
  await context.route('https://api.web3forms.com/**', route => route.abort())
})

test('openings show progress, fail independently and retry while general registration stays available', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  let fail = true
  await page.route('**/api/jobs', async route => {
    if (fail) {
      await wait
      await route.fulfill({ status: 503, json: { error: 'Unavailable' } })
    } else {
      await route.fulfill({ json: { jobs: [] } })
    }
  })
  await page.goto('/careers')
  const status = page.locator('.role-status')
  try {
    await expect(status).toContainText('Checking current openings')
    await expect(status).not.toContainText('no confirmed openings')
  } finally {
    release()
  }
  await expect(status).toContainText('We couldn’t load current openings')
  await expect(status).not.toContainText('no confirmed openings')
  await page.getByRole('link', { name: 'Send a general application' }).click()
  await expect(page.getByLabel('Position')).toHaveValue('General interest')
  await page.getByLabel('City').fill('Rawalpindi')
  fail = false
  await status.getByRole('button', { name: 'Retry' }).click()
  await expect(status).toContainText('We have no confirmed openings right now.')
  await expect(page.getByLabel('City')).toHaveValue('Rawalpindi')
  await expect(page.getByRole('link', { name: /Apply now/ })).toHaveCount(0)
})

test('only confirmed current jobs get Apply now and all evergreen interests remain selectable', async ({ page }) => {
  const job = {
    id: 'coordinator', title: 'Training coordinator', category: 'Training', location: 'Rawalpindi',
    arrangement: 'Office based', shift: 'Day', experience: 'One year', verified: true,
    deadline: '2099-08-01',
  }
  await page.route('**/api/jobs', route => route.fulfill({ json: { jobs: [
    job,
    { ...job, id: 'expired', title: 'Expired role', deadline: '2000-01-01' },
    { ...job, id: 'unverified', title: 'Draft role', verified: false },
  ] } }))
  await page.goto('/careers')
  await expect(page.locator('.role-status')).toContainText('1 confirmed opening.')
  await expect(page.getByRole('link', { name: /Apply now/ })).toHaveCount(1)
  await expect(page.locator('#directory article')).toHaveCount(7)
  await expect(page.locator('[name=position] option')).toHaveText(['General interest', job.title, ...site.interests])
  await page.getByRole('link', { name: 'Apply now for ' + job.title }).click()
  await expect(page.getByLabel('Position')).toHaveValue(job.title)
  for (const name of site.interests) {
    const entry = page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) })
    await entry.locator('summary').press('Enter')
    await expect(entry.locator('details p')).toBeVisible()
    await entry.getByRole('link', { name: 'Register interest in ' + name }).click()
    await expect(page.getByLabel('Position')).toHaveValue(name)
  }
  await page.getByRole('link', { name: 'Send a general application' }).click()
  await expect(page.getByLabel('Position')).toHaveValue('General interest')
  // Today's vacancy model has neither datePosted nor a full job description.
  await expect(page.locator('script[type="application/ld+json"]').filter({ hasText: 'JobPosting' })).toHaveCount(0)
})

test('oversized CV is blocked, errors link to fields and retry preserves a valid CV and request ID', async ({ page }) => {
  const ids: string[] = []
  await page.route('**/api/apply', async route => {
    const request = route.request()
    const data = await new Response(new Uint8Array(request.postDataBuffer()!), {
      headers: { 'Content-Type': request.headers()['content-type'] },
    }).formData()
    ids.push(String(data.get('requestId')))
    expect((data.get('resume') as File).name).toBe('fixture.pdf')
    await route.fulfill(ids.length === 1 ? { status: 503, json: { ok: false } } : { json: { ok: true } })
  })
  await page.goto('/careers#apply')
  const form = page.getByRole('form', { name: 'Job application' })
  const submit = form.locator('button[type=submit]')
  await submit.click()
  await form.getByRole('alert').getByRole('button', { name: 'Full name' }).click()
  await expect(form.getByLabel('Full Name')).toBeFocused()
  await form.getByLabel('Full Name').fill('Test Applicant')
  await form.getByLabel('Email Address').fill('applicant@example.invalid')
  await form.getByLabel('Phone or WhatsApp').fill('+1 202 555 0147')
  await form.getByLabel('City').fill('Rawalpindi')
  await form.getByLabel('Experience').fill('No experience yet')
  await form.getByRole('checkbox').check()
  const upload = form.locator('input[type=file]')
  const file = { name: 'fixture.pdf', mimeType: 'application/pdf' }
  await upload.setInputFiles({ ...file, buffer: Buffer.alloc(MAX_RESUME_BYTES + 1) })
  await submit.click()
  await expect(form.locator('#file-error')).toContainText('3 MB')
  expect(ids).toHaveLength(0)
  const pdf = await PDFDocument.create()
  pdf.addPage()
  await upload.setInputFiles({ ...file, buffer: Buffer.from(await pdf.save()) })
  await submit.click()
  await expect(form.getByRole('alert')).toContainText('couldn’t confirm receipt')
  await expect(upload).toHaveValue(/fixture\.pdf$/)
  await form.getByRole('button', { name: /Retry/ }).click()
  await expect(page.getByText('Your application has been received.')).toBeVisible()
  expect(ids).toHaveLength(2)
  expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/)
  expect(ids[1]).toBe(ids[0])
})
