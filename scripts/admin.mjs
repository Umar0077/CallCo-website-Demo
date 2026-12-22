import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { requirePrivatePath } from '../lib/inbox.mjs'
import { adminDB, passwordHash } from '../lib/admin-store.mjs'

// No credentials in command arguments, shell history or stdout.
const [, , action, destination] = process.argv
if (!['create', 'reset', 'install-hash'].includes(action) || !destination)
  throw new Error('Use node scripts/admin.mjs create|reset <absolute path to a new private file>.')
const db = adminDB()
const exists = db.prepare('SELECT 1 FROM account').get()
if (exists && action !== 'reset') throw new Error('Administrator already exists.')
if (!exists && action === 'reset') throw new Error('Create an administrator first.')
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
if (exists) db.prepare('UPDATE account SET digest=?, attempts=0, until_ms=0').run(digest)
else db.prepare('INSERT INTO account(id,digest) VALUES(1,?)').run(digest)
console.log('Administrator ' + (exists ? 'reset. All sessions ended.' : 'created.'))
