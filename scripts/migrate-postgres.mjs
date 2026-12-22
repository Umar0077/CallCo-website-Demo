// Run with SQLite writers stopped and the PostgreSQL schema initialized.
// Use --check immediately after migration, before accepting new writes.
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { carePosts } from '../content/blog/customer-care.ts'
import { fieldPosts } from '../content/blog/field-guides.ts'
import { postgresClient, requirePrivatePath } from '../lib/database.mjs'

class MigrationError extends Error {}

function snapshot(directory, filename) {
  const file = join(directory, filename)
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile())
    throw new MigrationError(`Expected a regular ${filename} file in CALLCO_DATA_DIR.`)
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF; BEGIN;')
    // The first read pins the snapshot until close rolls back the read transaction.
    if (db.prepare('PRAGMA quick_check').get().quick_check !== 'ok')
      throw new MigrationError(`Integrity check failed for ${filename}.`)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

function missingDocuments(website) {
  const exists = website.prepare('SELECT 1 FROM documents WHERE name=?')
  const seeds = []
  if (!exists.get('site')) {
    const site = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8'))
    seeds.push({ name: 'site', revision: 1, body: JSON.stringify(site) })
  }
  if (!exists.get('articles')) {
    // Mirror lib/blog.ts and blogDocument() in lib/cms.ts.
    const [featured, ...moreCare] = carePosts
    const articles = [featured, ...fieldPosts, ...moreCare].map(post => ({ ...post, published: true }))
    seeds.push({ name: 'articles', revision: 1, body: JSON.stringify(articles) })
  }
  return seeds
}

// Only fixed identifiers below enter SQLite statements. The first column is the primary key.
function source(db, table, columns, seeds = []) {
  const statement = db.prepare(`SELECT ${columns.join(',')} FROM ${table}`)
  return {
    table, columns,
    *rows() {
      yield* statement.iterate()
      yield* seeds
    },
  }
}

function matches(expected, actual) {
  if (expected instanceof Uint8Array)
    return Buffer.isBuffer(actual) && actual.equals(expected)
  // PostgreSQL BIGINTs are returned as decimal strings by default.
  if (typeof expected === 'number')
    return Number.isSafeInteger(expected) && String(expected) === String(actual)
  return expected === actual
}

async function transfer(tx, sources, checkOnly) {
  if (!checkOnly) {
    // Protect the empty-target check from concurrent imports and application writes.
    await tx`LOCK TABLE account, sessions, documents, images, callco_submissions, callco_limits
      IN SHARE ROW EXCLUSIVE MODE NOWAIT`
    for (const { table } of sources) {
      const rows = await tx`SELECT 1 FROM ${tx(table)} LIMIT 1`
      if (rows.length) throw new MigrationError(`PostgreSQL table ${table} is not empty.`)
    }
    for (const { table, columns, rows } of sources) {
      for (const row of rows())
        await tx`INSERT INTO ${tx(table)} ${tx(row, columns)}`
    }
  }

  // Read every persisted value back before commit, one row at a time to bound memory for files.
  const counts = {}
  for (const { table, columns, rows } of sources) {
    const key = columns[0]
    let count = 0
    for (const row of rows()) {
      const [stored] = await tx`SELECT * FROM ${tx(table)} WHERE ${tx(key)} = ${row[key]}`
      if (!stored || !columns.every(column => matches(row[column], stored[column])) ||
          (table === 'account' && !matches(1, stored.generation)))
        throw new MigrationError(`Row verification failed for ${table}.`)
      count++
    }
    const [result] = await tx`SELECT count(*) AS total FROM ${tx(table)}`
    if (!matches(count, result.total)) throw new MigrationError(`Count mismatch for ${table}.`)
    counts[table] = count
  }
  return counts
}

async function main() {
  const args = process.argv.slice(2)
  if (args.length > 1 || (args.length && args[0] !== '--check'))
    throw new MigrationError('Use node scripts/migrate-postgres.mjs [--check].')
  const checkOnly = args[0] === '--check'
  const directory = process.env.CALLCO_DATA_DIR
  if (!directory) throw new MigrationError('Set CALLCO_DATA_DIR to the private SQLite directory.')
  requirePrivatePath(directory)
  requirePrivatePath(realpathSync(directory))
  if (process.platform !== 'win32' && statSync(directory).mode & 0o077)
    throw new MigrationError('The SQLite directory must be private to its owner.')

  let website, inbox, sql
  try {
    website = snapshot(directory, 'website.sqlite')
    inbox = snapshot(directory, 'inbox.sqlite')
    const sources = [
      source(website, 'account', ['id', 'digest', 'attempts', 'until_ms']),
      // Never import authentication tokens. Verify the target has no sessions.
      { table: 'sessions', columns: ['id'], rows: () => [] },
      source(website, 'documents', ['name', 'revision', 'body'], missingDocuments(website)),
      source(website, 'images', ['path', 'data']),
      source(inbox, 'callco_submissions', ['id', 'kind', 'received', 'payload', 'resume', 'fingerprint']),
      source(inbox, 'callco_limits', ['bucket', 'expires', 'attempts']),
    ]
    sql = postgresClient()
    if (!sql) throw new MigrationError('Set DATABASE_URL or DATABASE_URL_FILE.')
    const mode = checkOnly ? 'isolation level repeatable read read only' : 'read write'
    const counts = await sql.begin(mode, tx => transfer(tx, sources, checkOnly))
    console.log(checkOnly ? 'Verified PostgreSQL rows.' : 'Imported and verified PostgreSQL rows.', counts)
  } finally {
    website?.close()
    inbox?.close()
    await sql?.end({ timeout: 3 })
  }
}

main().catch(error => {
  // Database errors can contain query parameters, credentials and personal data.
  console.error(error instanceof MigrationError ? error.message :
    'Migration failed. Check the private source directory, database connection and PostgreSQL schema.')
  process.exitCode = 1
})
