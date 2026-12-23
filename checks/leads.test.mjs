// Run in a separate process with node --test checks/leads.test.mjs.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { inbox } from '../database/inbox.mjs'

test('lead counts, search, retention, private fields and stable pagination', async t => {
  delete process.env.DATABASE_URL
  delete process.env.DATABASE_URL_FILE
  const directory = mkdtempSync(join(tmpdir(), 'callco-leads-'))
  process.env.CALLCO_DATA_DIR = directory
  const db = await inbox()
  t.after(async () => {
    await db.close()
    unlinkSync(join(directory, 'inbox.sqlite'))
    rmdirSync(directory)
  })
  const now = Date.now()
  const clock = t.mock.method(Date, 'now', () => now - 90 * 86400000)
  const fields = {
    name: 'Test Contact', email: 'contact@example.invalid', phone: '+1 202 555 0123',
    inquiryType: 'Business services', message: 'Request a call', consent: true,
  }
  await db.save(randomUUID(), 'contact', fields, null)
  clock.mock.mockImplementation(() => now)
  await db.save(randomUUID(), 'apply', fields, null)
  await db.save(randomUUID(), 'contact', { ...fields, inquiryType: 'Careers' }, null)
  await db.save(randomUUID(), 'contact', fields, Buffer.from('attachment'))
  assert.equal((await db.listLeads()).total, 0)

  const ids = Array.from({ length: 10 }, () => randomUUID()).sort()
  for (const id of ids) await db.save(id, 'contact', fields, null)
  clock.mock.mockImplementation(() => now + 1)
  const tracked = randomUUID()
  await db.save(tracked, 'contact', {
    ...fields, company: 'Test Company', inquiryType: 'Campaigns', message: 'Save 5% this month',
    utm_source: 'linkedin', utm_medium: 'social', utm_campaign: 'test_ad', extra: 'private',
  }, null)

  const first = await db.listLeads()
  assert.deepEqual(first.counts, { 'Business services': 10, Campaigns: 1, 'General inquiry': 0 })
  assert.equal(first.total, 11)
  assert.equal(first.pages, 2)
  const second = await db.listLeads('', '', 99)
  assert.equal(second.page, 2)
  assert.deepEqual([...first.items, ...second.items].map(row => row.id), [tracked, ...ids])
  const item = first.items[0]
  assert.equal(item.utm_campaign, 'test_ad')
  for (const key of ['extra', 'consent', 'resume', 'payload', 'fingerprint']) assert.ok(!(key in item))
  for (const term of ['LinkedIn', 'SOCIAL', 'test_ad', 'company', '%', '_'])
    assert.equal((await db.listLeads(term)).total, 1)
  assert.equal((await db.listLeads('private')).total, 0)
  assert.equal((await db.listLeads('contact@example.invalid', 'Campaigns')).total, 1)
  assert.equal((await db.listLeads('Request', 'Campaigns')).total, 0)
})
