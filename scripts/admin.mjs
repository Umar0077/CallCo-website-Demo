import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { requirePrivatePath } from '../lib/inbox.mjs'
import { adminDB, passwordHash, replacePassword } from '../lib/admin-store.mjs'

// No credentials in command arguments, shell history or stdout.
const [, , action, destination] = process.argv
if (!['create', 'reset', 'install-hash'].includes(action) || !destination)
  throw new Error('Use node scripts/admin.mjs create|reset <absolute path to a new private file>.')
const db = await adminDB()
try {
  const [account] = await db.query('SELECT digest FROM account WHERE id=1')
  if (account && action !== 'reset') throw new Error('Administrator already exists.')
  if (!account && action === 'reset') throw new Error('Create an administrator first.')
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
  if (account) {
    if (!await replacePassword(db, account.digest, digest)) throw new Error('Password changed concurrently.')
  } else {
    await db.query('INSERT INTO account(id,digest) VALUES(1,?)', [digest])
  }
  console.log('Administrator ' + (account ? 'reset. All sessions ended.' : 'created.'))
} finally {
  await db.close()
}
