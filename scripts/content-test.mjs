// Independent copy, so this test cannot save to the project's content/site.json.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { request as httpRequest } from 'node:http'

const dir = mkdtempSync(join(tmpdir(), 'callco-content-test-'))
let child
try {
  for (const name of ['scripts', 'shared', 'content', 'public/images'])
    mkdirSync(join(dir, name), { recursive: true })
  copyFileSync(new URL('../shared/content-schema.mjs', import.meta.url), join(dir, 'shared/content-schema.mjs'))
  for (const name of [
    'content.mjs',
    'content-ui.mjs',
    'content.html',
    'content.css',
  ]) {
    copyFileSync(new URL(name, import.meta.url), join(dir, 'scripts', name))
  }
  const file = join(dir, 'content/site.json')
  copyFileSync(new URL('../content/site.json', import.meta.url), file)
  const initial = JSON.parse(readFileSync(file, 'utf8'))
  for (const { src } of initial.gallery) {
    assert.match(src, /^\/images\/[a-z0-9_-]+\.(webp|avif|png|jpe?g)$/i)
    writeFileSync(join(dir, 'public/images', src.split('/').at(-1)), '')
  }
  child = spawn(process.execPath, ['scripts/content.mjs'], {
    cwd: dir,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  let link
  for await (const line of createInterface({ input: child.stdout })) {
    if (line.startsWith('http://127.0.0.1:')) {
      link = new URL(line)
      break
    }
  }
  assert.ok(link)
  const headers = {
    origin: link.origin,
    authorization: 'Bearer ' + link.hash.slice(1),
    'content-type': 'application/json',
  }
  const post = (path, body, extra) =>
    fetch(link.origin + path, {
      method: 'POST',
      headers: { ...headers, ...extra },
      body: JSON.stringify(body),
    })
  const res = await post('/load', {})
  assert.equal(res.status, 200)
  const { data } = await res.json()
  assert.deepEqual(data, initial)
  assert.equal((await post('/load', {}, { origin: 'https://other.invalid' })).status, 403)
  assert.equal((await post('/save', {}, { authorization: '' })).status, 403)
  assert.equal(
    await new Promise((resolve, reject) => {
      const req = httpRequest(link.origin + '/', { headers: { Host: 'wrong.invalid' } }, (r) => {
        r.resume()
        resolve(r.statusCode)
      })
      req.on('error', reject)
      req.end()
    }),
    403,
  )
  assert.equal((await fetch(link.origin + '/content/site.json')).status, 404)
  const match = { 'If-Match': res.headers.get('ETag') }
  for (const change of [
    (copy) => {
      copy.gallery[0].src = '/images/../../.env'
    },
    (copy) => {
      copy.gallery[0].src = '/images/absent.webp'
    },
    (copy) => {
      copy.socials.LinkedIn = 'javascript:alert(1)'
    },
    (copy) => {
      copy.jobs.push({ verified: true })
    },
    (copy) => {
      copy.phones = []
    },
    (copy) => {
      copy.faq[0].push('Unexpected')
    },
  ]) {
    const sample = structuredClone(data)
    change(sample)
    assert.equal((await post('/save', sample, match)).status, 422)
  }
  data.jobs = []
  data.home.closing = 'Test closing'
  assert.equal((await post('/save', data, match)).status, 200)
  assert.equal((await post('/save', initial, match)).status, 409)
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), data)
  console.log('Editor access, field validation, save and revision checks passed.')

  if (process.argv.includes('--browser')) {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch({ channel: 'chrome', headless: true })
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('pageerror', (err) => errors.push(err.message))
      await page.goto(link.href)
      const click = (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
      await click('+ Add vacancy')
      await click('Save changes')
      assert.match(await page.locator('#status').innerText(), /Enter a value/)
      for (const name of ['Title', 'Category', 'Location', 'Shift', 'Required experience']) {
        await page.getByLabel(name, { exact: true }).fill('Test ' + name)
      }
      await page.getByLabel('I confirm this vacancy').check()
      await click('Homepage')
      await page.getByLabel('Headline line 1').fill('Test headline')
      await click('Phone numbers')
      await click('+ Add number')
      await page.getByLabel('International number').last().fill('+92 300 1111111')
      await click('Save changes')
      await page.getByText('Saved locally.', { exact: false }).waitFor({ timeout: 5000 })
      const saved = JSON.parse(readFileSync(file, 'utf8'))
      assert.equal(saved.jobs[0].verified, true)
      assert.equal(saved.home.headline[0], 'Test headline')
      assert.equal(saved.phones.at(-1), '+92 300 1111111')
      assert.deepEqual(errors, [])
      console.log('Chrome form, validation, section changes and vacancy save passed.')
    } finally {
      await browser.close()
    }
  }
} finally {
  if (child?.pid && child.exitCode === null) {
    const exit = once(child, 'exit')
    child.kill()
    await exit
  }
  // Only the unique temporary directory returned by mkdtempSync above.
  assert.equal(dirname(resolve(dir)), resolve(tmpdir()))
  assert.match(basename(dir), /^callco-content-test-[a-zA-Z0-9]{6}$/)
  rmSync(dir, { recursive: true, force: true })
}
