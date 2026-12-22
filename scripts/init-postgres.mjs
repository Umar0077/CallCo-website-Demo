import { postgresDatabase } from '../database/connection.mjs'
import { initWebsite, initInbox } from '../database/schema.mjs'

async function main() {
  const db = postgresDatabase()
  if (!db) throw new Error('Configure PostgreSQL first.')
  try {
    await initWebsite(db)
    await initInbox(db)
    console.log('PostgreSQL schema ready.')
  } finally {
    await db.close()
  }
}

main().catch(() => {
  console.error('Could not initialize PostgreSQL. Check the database configuration and schema permissions.')
  process.exitCode = 1
})
