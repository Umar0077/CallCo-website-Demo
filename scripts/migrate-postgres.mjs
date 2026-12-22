import { MigrationError, migratePostgres } from '../database/migrate-postgres.mjs'

try {
  const args = process.argv.slice(2)
  if (args.length > 1 || (args.length && args[0] !== '--check'))
    throw new MigrationError('Use node scripts/migrate-postgres.mjs [--check].')
  const checkOnly = args[0] === '--check'
  const counts = await migratePostgres({ checkOnly })
  console.log(checkOnly ? 'Verified PostgreSQL rows.' : 'Imported and verified PostgreSQL rows.', counts)
} catch (error) {
  // Database errors can contain query parameters, credentials and personal data.
  console.error(error instanceof MigrationError ? error.message :
    'Migration failed. Check the private source directory, database connection and PostgreSQL schema.')
  process.exitCode = 1
}
