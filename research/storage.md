# Website storage and private form inbox

Both forms save to a database. A successful response confirms storage only. The optional [Web3Forms integration](marketing.md#contact-email) requests an email for each new contact. The Super Admin can search business inquiries under Form leads. The trusted operator can use the CLI below for all submissions including applications. Assign someone to review the inbox regularly.

## Deployment

Run from the project root on a persistent Node.js host using Node 24 LTS with `node:sqlite` and worker threads. Build from `app/`, `frontend/`, `backend/`, `database/`, `shared/` and `content/`. Include `scripts/` for operator commands and retain `backend/check-pdf.mjs` and its runtime dependencies when packaging a traced server bundle. A static export cannot handle submissions.

Set server environment variables in the deployment secret store. Use the exact public origin, including any nonstandard port. Redirect other hostnames to it before serving the forms. Keep credentials out of git, client bundles and NEXT_PUBLIC variables. The following values illustrate a PostgreSQL configuration.

```dotenv
SITE_URL=https://www.example.com
DATABASE_URL_FILE=/var/lib/callco/website-pg.url
CALLCO_TRUST_PROXY=0
```

- **PostgreSQL** stores the CMS and inbox together. Give the app and operator commands either `DATABASE_URL` or `DATABASE_URL_FILE`. The file must contain the full connection URL and have an absolute path outside the project and web root. Use an owner-only file (0600 on Unix) in a private directory. Remote connections validate server certificates. Configure a trusted CA for private servers.
- Use an isolated PostgreSQL database and a dedicated account. Before first use and before installing the reporting release, run `node scripts/init-postgres.mjs` with permission to create tables in the target schema. It initializes `account`, `sessions`, `report_viewers`, `report_sessions`, `documents`, `images`, `callco_submissions` and `callco_limits`. The application needs read and write access to these tables. A configured PostgreSQL connection takes priority over SQLite. Connection failures never switch the app to SQLite.
- **SQLite** supports a single host. Leave both PostgreSQL settings empty and set `CALLCO_DATA_DIR` to a persistent absolute path outside the project, web root and cloud-sync folders. Restrict access to the service account (0700 on Unix or an owner-only ACL on Windows). The CMS uses `website.sqlite` and forms use `inbox.sqlite`. Without any storage settings, development uses `~/.callco-bpo` and production serves bundled content with writes disabled.

## Migrate from SQLite

1. Stop the app and scheduled writers. Back up both SQLite databases privately, including any outstanding journal files. Keep the previous release and configuration for rollback.
2. From the release directory, set `CALLCO_DATA_DIR` to the original private directory and configure PostgreSQL for an **empty target**. Run these commands in order, stopping on any error.

   ```sh
   node scripts/init-postgres.mjs
   node scripts/migrate-postgres.mjs
   node scripts/migrate-postgres.mjs --check
   ```

3. The import reads both SQLite files, preserves the admin password hash, content, uploads, submissions, PDFs and rate limits, and skips sessions. It seeds missing site and article documents from the release. It refuses a populated target and verifies every row before committing. The read-only `--check` compares both stores again **before any new writes**, including logins or inbox commands.
4. After verification, start the app and scheduled jobs with the same PostgreSQL setting. Check the public site, blog and admin sign-in. Keep the SQLite originals private. For rollback before new writes, restore the previous release and SQLite settings. After any new writes, reconcile changes before switching stores to avoid losing data.

Back up all eight PostgreSQL tables together using a provider snapshot or `pg_dump`. For SQLite, use the online backup API for each file. Back up the OAuth token encryption key separately. Test restores in isolation with Google and Web3Forms credentials removed.

## Form protection

- Serve only over HTTPS. Keep the public host intact between proxy and Node. Set `CALLCO_TRUST_PROXY=1` only if direct traffic to Node is blocked and the gateway **overwrites** X-Real-IP with one validated client IP. Missing or malformed trusted addresses fail closed. Untrusted forwarding headers are ignored by default. Allow multipart requests slightly above 3 MiB at the gateway, cap connections, enforce request timeouts and apply upstream abuse controls.
- The app allows 15 requests per trusted IP or 60 total on an unproxied installation, plus six validated attempts per email address in each fixed ten-minute window. Both endpoints share those limits. Only short-lived hashes are used for rate keys. Requests with a filled honeypot, a foreign or absent Origin, duplicate fields, invalid content or missing consent cannot create records.

## Operator workflow

Run commands privately from the project root using the same environment and storage settings as the web process. The CLI uses the process environment directly. When using a local env file, pass `node --env-file=.env.local scripts/inbox.mjs list`. Verify the intended storage before viewing or deleting anything. Set NODE_ENV to production on production CLI jobs to disallow fallback.

```sh
node scripts/inbox.mjs list
node scripts/inbox.mjs list 2
node scripts/inbox.mjs show UUID
node scripts/inbox.mjs resume UUID /private/review/UUID.pdf
node scripts/inbox.mjs delete UUID
node scripts/inbox.mjs purge
```

Listing shows 100 records per page with UTC receipt time, type and ID. Replace UUID with a listed identifier. The show command displays private information, including the recorded consent. Avoid terminal recording and shared consoles. Each resume export needs a fresh, absolute PDF path in an existing, protected directory outside the project. Exports never overwrite an existing file.

PDF acceptance checks include extension, MIME, size, signature, end marker, document parsing, presence of pages and checks for active features. Parsing runs in a worker with a timeout and heap limit. Treat exports as untrusted. Use an approved private malware scanner and an isolated, patched viewer before staff review. Never send applicant data to public scanning sites. Delete exported copies immediately after use.

## Retention and incident handling

The default policy deletes records and their attached files after 90 days. Expiry runs on incoming form attempts and CLI operations. **Schedule the purge command daily** to handle quiet periods. Align backup expiration with the approved policy, protect database volumes and backups with encryption, and account for separately exported files. Verify the requester's identity before early removal. Confirm the matching ID with the show command, then delete that ID. A deletion cannot be undone through the CLI.

Failures log only the form type and processing stage. Investigate 503s through configuration, connectivity, permissions, capacity, proxy settings and worker availability. Do not log request bodies or credentials. Confirm the proposed retention, notice and operator access with CallCo before accepting personal data.

## Isolated test

Unset `DATABASE_URL` and `DATABASE_URL_FILE` before running `node node_modules/@playwright/test/cli.js test -c checks/playwright.config.ts`. This handler-level test creates a disposable SQLite database and exercises real PDF processing, retries, validation, throttling, private export and deletion. Test the selected production engine, gateway and backup procedure in staging before launch.
