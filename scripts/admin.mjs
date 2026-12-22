import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { passwordHash } from '../backend/password.mjs'
import { createAccount, currentDigest, replacePassword } from '../database/accounts.mjs'
import { closeWebsite, requirePrivatePath } from '../database/connection.mjs'

// No credentials in command arguments, shell history or stdout.
const [, , action, destination] = process.argv
if (!['create', 'reset', 'install-hash'].includes(action) || !destination)
  throw new Error('Use node scripts/admin.mjs create|reset <absolute path to a new private file>.')
try {
  const current = await currentDigest()
  if (current !== undefined && action !== 'reset') throw new Error('Administrator already exists.')
  if (current === undefined && action === 'reset') throw new Error('Create an administrator first.')
  requirePrivatePath(destination)
  let digest
  if (action === 'install-hash') {
    digest = readFileSync(destination, 'utf8').trim()
    if (!/^[a-f0-9]{48}:[a-f0-9]{128}$/.test(digest)) throw new Error('Invalid password hash.')
  } else {
    const password = randomBytes(24).toString('base64url')
    digest = await passwordHash(password)
    writeFileSync(destination, 'Username: admin\nPassword: ' + password + '\n', { flag: 'wx', mode: 0o600 })
  }
  if (current !== undefined) {
    if (!await replacePassword(current, digest)) throw new Error('Password changed concurrently.')
  } else {
    await createAccount(digest)
  }
  console.log('Administrator ' + (action === 'reset' ? 'reset. All sessions ended.' : 'created.'))
} finally {
  await closeWebsite()
}
