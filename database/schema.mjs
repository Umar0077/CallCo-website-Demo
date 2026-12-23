export async function initWebsite({ query, postgres }) {
  await query(`CREATE TABLE IF NOT EXISTS account (
    id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0, until_ms BIGINT NOT NULL DEFAULT 0
    ${postgres ? ', generation INTEGER NOT NULL DEFAULT 1' : ''}
  )`)
  await query(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, expires BIGINT NOT NULL
    ${postgres ? ', generation INTEGER NOT NULL' : ''}
  )`)
  if (!postgres) await query('PRAGMA foreign_keys=ON')
  await query(`CREATE TABLE IF NOT EXISTS report_viewers (
    id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE CHECK(username <> 'admin'), digest TEXT NOT NULL
  )`)
  await query(`CREATE TABLE IF NOT EXISTS report_sessions (
    id TEXT PRIMARY KEY, expires BIGINT NOT NULL, viewer_id TEXT NOT NULL REFERENCES report_viewers(id) ON DELETE CASCADE
    ${postgres ? ', generation INTEGER NOT NULL' : ''}
  )`)
  await query('CREATE INDEX IF NOT EXISTS report_sessions_viewer ON report_sessions(viewer_id)')
  await query('CREATE TABLE IF NOT EXISTS documents (name TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL)')
  await query('CREATE TABLE IF NOT EXISTS images (path TEXT PRIMARY KEY, data BYTEA NOT NULL)')
  if (!postgres) {
    await query(`CREATE TRIGGER IF NOT EXISTS reset_sessions AFTER UPDATE OF digest ON account
      BEGIN DELETE FROM sessions; END`)
    await query(`CREATE TRIGGER IF NOT EXISTS reset_report_sessions AFTER UPDATE OF digest ON account
      BEGIN DELETE FROM report_sessions; END`)
  }
}

export async function initInbox({ query }) {
  await query(`CREATE TABLE IF NOT EXISTS callco_submissions (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, received BIGINT NOT NULL,
    payload TEXT NOT NULL, resume BYTEA, fingerprint TEXT NOT NULL
  )`)
  await query('CREATE INDEX IF NOT EXISTS callco_received ON callco_submissions(received)')
  await query(`CREATE TABLE IF NOT EXISTS callco_limits (
    bucket TEXT PRIMARY KEY, expires BIGINT NOT NULL, attempts INTEGER NOT NULL
  )`)
  await query('CREATE INDEX IF NOT EXISTS callco_expiry ON callco_limits(expires)')
}
