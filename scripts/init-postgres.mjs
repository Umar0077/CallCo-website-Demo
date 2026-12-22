import { openDatabase, postgresClient } from '../lib/database.mjs'
import { initAdmin } from '../lib/admin-store.mjs'
import { initInbox } from '../lib/inbox.mjs'

async function main() {
  const sql = postgresClient()
  if (!sql) throw new Error('Configure PostgreSQL first.')
  try {
    const db = await openDatabase('website.sqlite')
    await initAdmin(db)
    await initInbox(db)
    console.log('PostgreSQL schema ready.')
  } finally {
    await sql.end({ timeout: 3 })
  }
}

main().catch(() => {
  console.error('Could not initialize PostgreSQL. Check the database configuration and schema permissions.')
  process.exitCode = 1
})
