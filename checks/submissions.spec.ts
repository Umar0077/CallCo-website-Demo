import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { PDFDocument } from 'pdf-lib'
import { POST as apply } from '../app/api/apply/route'
import { POST as contact } from '../app/api/contact/route'
import { inbox } from '../database/inbox.mjs'
import { closeWebsite } from '../database/connection.mjs'

const origin = 'http://localhost:3080'
const common = {
  name: 'Test Person',
  email: 'example@example.com',
  phone: '+1 (202) 555-0101',
  consent: 'true',
}
const inquiry = { ...common, message: 'Please send details.', inquiryType: 'General inquiry' }
const fields = {
  ...common,
  city: 'Test city',
  position: 'General interest',
  experience: 'None',
  arrangement: 'Either',
}
const cli = (...args: string[]) =>
  execFileSync(process.execPath, ['scripts/inbox.mjs', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })

function post(values: Record<string, string | File>, headers = {}) {
  const body = new FormData()
  body.set('requestId', randomUUID())
  for (const [name, value] of Object.entries(values)) body.set(name, value)
  return new Request(origin, { method: 'POST', headers: { origin, ...headers }, body })
}

async function resume(active = false) {
  const pdf = await PDFDocument.create()
  pdf.addPage()
  if (active) pdf.addJavaScript('fixture', '')
  return new File([Buffer.from(await pdf.save())], 'resume.pdf', { type: 'application/pdf' })
}

test('private inbox, validation, deduplication, PDFs, operator review and limits', async () => {
  // Test only on an isolated temporary database. Never use configured production storage.
  delete process.env.DATABASE_URL
  delete process.env.DATABASE_URL_FILE
  delete process.env.CALLCO_TRUST_PROXY
  delete process.env.WEB3FORMS_ACCESS_KEY_FILE
  const publicId = randomUUID()
  process.env.WEB3FORMS_ACCESS_KEY = publicId
  process.env.SITE_URL = origin
  const directory = mkdtempSync(join(tmpdir(), 'callco-inbox-'))
  process.env.CALLCO_DATA_DIR = directory
  const db = await inbox()
  const path = join(directory, 'resume.pdf')
  const keyFile = join(directory, 'test-form-id')
  const clock = Date.now
  const now = clock()
  try {
    const old = randomUUID()
    Date.now = () => now - 91 * 86400000
    await db.save(old, 'contact', inquiry, null)
    expect(await db.list()).toHaveLength(1)
    // Hold time steady across the test so crossing a ten-minute boundary cannot reset the quota.
    Date.now = () => now
    await db.purge()
    expect(await db.show(old)).toBeUndefined()
    expect((await contact(post(inquiry, { origin: 'https://other.example' }))).status).toBe(403)
    expect((await contact(post(inquiry, { 'content-type': 'text/plain' }))).status).toBe(415)
    expect((await contact(post({ ...inquiry, consent: 'false' }))).status).toBe(422)
    const honeypot = await contact(post({ ...inquiry, website: 'test' }))
    expect(honeypot.status).toBe(400)
    expect(await honeypot.text()).not.toContain(publicId)
    // Model a chunked incoming HTTP body. Serializing the FormData first keeps
    // Node's outbound encoder from writing again after the handler cancels it.
    const oversized = post({ ...inquiry, message: 'x'.repeat(70000) })
    const bytes = await oversized.arrayBuffer()
    const incoming = new Request(origin, { method: 'POST', headers: oversized.headers, body: bytes })
    expect((await contact(incoming)).status).toBe(413)
    expect((await contact(post(inquiry, { 'content-length': '70000' }))).status).toBe(413)
    const id = randomUUID()
    const payload = { ...inquiry, requestId: id }
    const results = await Promise.all([contact(post(payload)), contact(post(payload))])
    const receipts = await Promise.all(results.map(result => result.json()))
    expect(receipts).toEqual(expect.arrayContaining([{ ok: true }, { ok: true, web3formsAccessKey: publicId }]))
    for (const result of results) expect(result.headers.get('cache-control')).toContain('no-store')
    expect((await contact(post({ ...payload, message: 'A second message' }))).status).toBe(409)
    expect(await db.list()).toHaveLength(1)
    expect(cli('list')).toContain(id)
    expect(JSON.parse(cli('show', id)).fields.consent).toBe(true)
    cli('delete', id)
    expect(await db.list()).toHaveLength(0)

    const bad = new File(['%PDF-1.7\n%%EOF'], 'bad.pdf', { type: 'application/pdf' })
    expect((await apply(post({ ...fields, resume: bad }))).status).toBe(422)
    expect((await apply(post({ ...fields, resume: await resume(true) }))).status).toBe(422)
    const file = await resume()
    expect((await apply(post({ ...fields, position: 'Unknown', resume: file }))).status).toBe(422)
    const job = randomUUID()
    const application = await apply(post({ ...fields, resume: file, requestId: job }))
    expect(application.status).toBe(200)
    expect(await application.json()).toEqual({ ok: true })
    cli('resume', job, path)
    expect(readFileSync(path).equals(Buffer.from(await file.arrayBuffer()))).toBe(true)
    cli('delete', job)
    expect(await db.resume(job)).toBeUndefined()
    const denied = await contact(post(inquiry))
    expect(denied.status).toBe(429)
    expect(Number(denied.headers.get('Retry-After'))).toBeGreaterThan(0)

    delete process.env.WEB3FORMS_ACCESS_KEY
    writeFileSync(keyFile, publicId + '\n', { mode: 0o600 })
    process.env.WEB3FORMS_ACCESS_KEY_FILE = keyFile
    const fromFile = await contact(post({ ...inquiry, email: 'file@example.invalid' }))
    expect(await fromFile.json()).toEqual({ ok: true, web3formsAccessKey: publicId })
    process.env.WEB3FORMS_ACCESS_KEY_FILE = 'invalid-relative-path'
    const record = randomUUID()
    const misconfigured = await contact(post({ ...inquiry, email: 'saved@example.invalid', requestId: record }))
    expect(await misconfigured.json()).toEqual({ ok: true })
    expect((await db.show(record))?.fields.message).toBe(inquiry.message)
    delete process.env.WEB3FORMS_ACCESS_KEY_FILE
    expect(await (await contact(post({ ...inquiry, email: 'disabled@example.invalid' }))).json()).toEqual({ ok: true })
  } finally {
    Date.now = clock
    await db.close()
    await closeWebsite()
    for (const file of [path, keyFile, join(directory, 'inbox.sqlite'), join(directory, 'website.sqlite')]) {
      try {
        unlinkSync(file)
      } catch {
        /* May not have been created. */
      }
    }
    rmdirSync(directory)
  }
})
