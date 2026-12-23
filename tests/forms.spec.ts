import { randomUUID } from 'node:crypto'
import { expect, test, type Locator } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import site from '../content/site.json'
import { stubOfficeMap } from './office-map'

test.use({ reducedMotion: 'reduce', serviceWorkers: 'block' })

test.beforeEach(async ({ baseURL, context }) => {
  test.skip(
    !baseURL || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname),
    'These tests write synthetic records to an isolated local inbox.',
  )
  // Never send a real email, even if the local test server has notifications enabled.
  await context.route('https://api.web3forms.com/**', route => route.abort())
})

async function fillIdentity(form: Locator) {
  const email = 'test-' + randomUUID() + '@example.invalid'
  await form.getByLabel('Full Name').fill('CallCo Test')
  await form.getByLabel('Email Address').fill(email)
  await form.getByLabel(/Phone/).fill('+1 202 555 0147')
  return email
}

test('a service inquiry starts with its subject and leaves it editable', async ({ page }) => {
  await stubOfficeMap(page)
  const service = site.services[0].title
  await page.goto('/contact?service=' + encodeURIComponent(service) + '#inquiry')
  const form = page.getByRole('form', { name: 'Contact form' })
  await expect(form.getByLabel('Inquiry Type')).toHaveValue('Business services')
  const message = form.getByLabel('Message')
  await expect(message).toHaveValue(new RegExp(service))
  await message.fill('I have a question about a new project.')
  await expect(message).toHaveValue('I have a question about a new project.')
})

test('a new contact requests one email and keeps its receipt if the provider fails', async ({ page }) => {
  await stubOfficeMap(page)
  const publicId = randomUUID()
  const messages: FormData[] = []
  let saved = 0
  await page.route('**/api/contact', route => route.fulfill({
    json: ++saved === 1 ? { ok: true, web3formsAccessKey: publicId } : { ok: true },
  }))
  await page.route('https://api.web3forms.com/submit', async route => {
    const request = route.request()
    const headers = { 'Content-Type': request.headers()['content-type'] }
    messages.push(await new Response(request.postData(), { headers }).formData())
    await route.fulfill({
      status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, json: { success: false },
    })
  })
  await page.goto('/contact?utm_source=internal_test')
  const form = page.getByRole('form', { name: 'Contact form' })
  const success = page.getByText("Your message has been received. We'll be in touch.")
  for (let attempt = 0; attempt < 2; attempt++) {
    const email = await fillIdentity(form)
    await form.getByLabel('Message').fill('I have a question about calling campaigns.')
    await form.getByRole('checkbox').check()
    await form.getByRole('button', { name: 'Send Message' }).click()
    await expect(success).toBeVisible()
    if (!attempt) {
      await expect.poll(() => messages.length).toBe(1)
      expect(Object.fromEntries(messages[0])).toEqual({
        access_key: publicId, subject: 'CallCo website · General inquiry', name: 'CallCo Test',
        email, phone: '+1 202 555 0147', inquiryType: 'General inquiry',
        message: 'I have a question about calling campaigns.',
      })
      await page.getByRole('button', { name: 'Return to form' }).click()
    }
  }
  expect(messages).toHaveLength(1)
})

test('campaign inquiry validates, retries unchanged data once and waits for receipt', async ({ page }) => {
  await stubOfficeMap(page)
  const ids: string[] = []
  const success = page.getByText("Your message has been received. We'll be in touch.")
  let unblock!: () => void
  const hold = new Promise<void>((resolve) => {
    unblock = resolve
  })
  await page.route('**/api/contact', async (route) => {
    const request = route.request()
    const id = request.postData()?.match(/name="requestId"\s+([\da-f-]{36})/i)?.[1]
    ids.push(id || '')
    if (ids.length === 1) {
      await route.fulfill({ status: 503, json: { ok: false, error: 'Please try again shortly.' } })
      return
    }
    await hold
    await route.continue()
  })

  const campaign = site.campaigns[0].title
  await page.goto('/contact?campaign=' + encodeURIComponent(campaign) + '#inquiry')
  const form = page.getByRole('form', { name: 'Contact form' })
  const button = form.locator('button[type=submit]')
  await expect(form.getByLabel('Inquiry Type')).toHaveValue('Campaigns')
  expect(await form.getByLabel('Message').inputValue()).toContain(campaign)
  await form.getByLabel('Email Address').fill('bad-address')
  await button.click()
  await expect(form.getByText('Enter a valid email address.')).toBeVisible()
  await expect(form.getByText('Please confirm your consent to continue.')).toBeVisible()
  expect(ids).toHaveLength(0)

  const email = await fillIdentity(form)
  await form.getByLabel('Company Name').fill('Test Organization')
  const message = 'Please share information about ' + campaign + '.'
  await form.getByLabel('Message').fill(message)
  await form.getByRole('checkbox').check()
  await button.click()
  await expect(form.getByRole('alert')).toHaveText('Please try again shortly.')
  await expect(success).toHaveCount(0)
  await expect(form.getByLabel('Email Address')).toHaveValue(email)
  await expect(form.getByLabel('Company Name')).toHaveValue('Test Organization')
  await expect(form.getByRole('checkbox')).toBeChecked()
  await expect(form.getByLabel('Message')).toHaveValue(message)

  await button.click()
  try {
    await expect(button).toBeDisabled()
    await expect(button).toContainText('Sending')
    await expect.poll(() => ids.length).toBe(2)
    await form.evaluate((node) => (node as HTMLFormElement).requestSubmit())
    await expect(button).toBeDisabled()
    await expect(success).toHaveCount(0)
  } finally {
    unblock()
  }
  await expect(success).toBeVisible()
  expect(ids).toHaveLength(2)
  expect(ids[0]).toBeTruthy()
  expect(ids[1]).toBe(ids[0])
  await page.getByRole('button', { name: 'Return to form' }).click()
  await expect(form.getByLabel('Full Name')).toHaveValue('')
  await expect(form.getByRole('checkbox')).not.toBeChecked()
})

test('career interest preserves edits, rejects invalid uploads and stores a valid PDF once', async ({
  page,
}) => {
  const status: number[] = []
  page.on('response', (response) => {
    if (response.url().endsWith('/api/apply') && response.request().method() === 'POST')
      status.push(response.status())
  })
  await page.goto('/careers')
  const role = page.locator('#directory article').first()
  const title = await role.getByRole('heading').innerText()
  const register = role.getByRole('link')
  await register.click()
  const form = page.getByRole('form', { name: 'Job application' })
  const position = form.getByLabel('Position')
  await expect(position).toHaveValue(title)
  const email = await fillIdentity(form)
  await form.getByLabel('City').fill('Rawalpindi')
  await form.getByLabel('Experience').fill('No experience yet')
  await form.getByLabel('Preferred Work Arrangement').selectOption('Remote')
  await position.selectOption('General interest')
  await register.click()
  await expect(position).toHaveValue(title)
  await expect(form.getByLabel('Email Address')).toHaveValue(email)
  await form.getByRole('checkbox').check()

  const upload = form.locator('input[type=file]')
  const submit = form.getByRole('button', { name: 'Submit Application' })
  await upload.setInputFiles({ name: 'resume.txt', mimeType: 'text/plain', buffer: Buffer.from('Invalid') })
  await submit.click()
  await expect(form.locator('#file-error')).toContainText('PDF')
  expect(status).toEqual([])

  const file = { name: 'resume.pdf', mimeType: 'application/pdf' }
  await upload.setInputFiles({ ...file, buffer: Buffer.from('This is invalid PDF data.') })
  await submit.click()
  await expect(form.locator('#file-error')).toContainText('valid, unprotected PDF')
  expect(status).toEqual([422])
  await expect(form.getByLabel('Email Address')).toHaveValue(email)

  const pdf = await PDFDocument.create()
  pdf.addPage().drawText('Synthetic resume for local form tests')
  await upload.setInputFiles({ ...file, buffer: Buffer.from(await pdf.save()) })
  await submit.click()
  await expect(page.getByText('Your application has been received.')).toBeVisible()
  expect(status).toEqual([422, 200])
  await register.click()
  await expect(position).toHaveValue(title)
  await expect(form.getByLabel('Email Address')).toHaveValue('')
  await expect(upload).toHaveValue('')
})
