// Run with node --test checks/report-access.test.mjs against a fresh temporary SQLite database.
import assert from 'node:assert/strict'
import { mkdtempSync, rmdirSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  createAccount, createSession, createViewer, createViewerSession, deleteSession, deleteViewer,
  hasSession, hasViewerSession, loginAttempt, replacePassword, viewerAccount, viewerNames,
} from '../database/accounts.mjs'
import { closeWebsite } from '../database/connection.mjs'

test('report sessions stay separate, expire and cannot outlive a removed or recreated user', async t => {
  delete process.env.DATABASE_URL
  delete process.env.DATABASE_URL_FILE
  const directory = mkdtempSync(join(tmpdir(), 'callco-reports-'))
  process.env.CALLCO_DATA_DIR = directory
  t.after(async () => {
    await closeWebsite()
    unlinkSync(join(directory, 'website.sqlite'))
    rmdirSync(directory)
  })
  const now = Date.now()
  const expires = now + 60000
  await createAccount('owner-digest')
  assert.ok(await createSession('owner', now, expires, 'owner-digest'))
  assert.ok(await createViewer('analyst', 'viewer-digest'))
  assert.equal(await createViewer('analyst', 'different'), false)
  assert.deepEqual(await viewerNames(), ['analyst'])
  const initial = await viewerAccount('analyst')
  assert.ok(await createViewerSession('viewer', now, expires, initial, await loginAttempt(now)))
  assert.ok(await hasViewerSession('viewer', now))
  assert.equal(await hasViewerSession('viewer', expires), false)
  assert.equal(await hasSession('viewer', now), false)
  assert.equal(await hasViewerSession('owner', now), false)
  const pending = await loginAttempt(now)
  assert.ok(await deleteViewer('analyst'))
  assert.ok(await createViewer('analyst', 'viewer-digest'))
  assert.equal(await hasViewerSession('viewer', now), false)
  assert.equal(await createViewerSession('stale', now, expires, initial, pending), false)
  const current = await viewerAccount('analyst')
  assert.ok(await createViewerSession('second', now, expires, current, await loginAttempt(now)))
  await deleteSession('second')
  assert.equal(await hasViewerSession('second', now), false)
  assert.ok(await hasSession('owner', now))
  assert.ok(await createViewerSession('third', now, expires, current, await loginAttempt(now)))
  assert.ok(await replacePassword('owner-digest', 'new-owner-digest'))
  assert.equal(await hasSession('owner', now), false)
  assert.equal(await hasViewerSession('third', now), false)
  assert.equal(await createViewerSession('after-reset', now, expires, current, pending), false)
  // Only the viewer's successful login is refunded. The first failed attempt still counts.
  await loginAttempt(now)
  assert.ok(await createViewerSession('fourth', now, expires, current, await loginAttempt(now)))
  const attempts = await Promise.all(Array.from({ length: 10 }, () => loginAttempt(now)))
  assert.equal(attempts.filter(attempt => attempt.status === 'limited').length, 1)
})
