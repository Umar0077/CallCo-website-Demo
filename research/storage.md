# Private form inbox

Both forms save to a database. A successful response confirms storage only. There is no email integration or public inbox endpoint. The trusted operator uses the server CLI below. Assign someone to review the inbox regularly.

## Deployment

Run from the project root on a persistent Node.js host using a current LTS release with `node:sqlite` and worker threads. Keep `scripts/check-pdf.mjs`, `scripts/inbox.mjs`, `lib/inbox.mjs`, `pdf-lib`, `postgres` and `zod` in the deployment. A static export cannot handle submissions. Include these files explicitly if packaging only a traced server bundle.

Set server environment variables in the deployment secret store. Use the exact public origin, including any nonstandard port. Redirect other hostnames to it before serving the forms. Keep credentials out of git, client bundles and NEXT_PUBLIC variables. The following values illustrate a PostgreSQL configuration.

```dotenv
SITE_URL=https://www.example.com
DATABASE_URL=postgresql://callco:REPLACE_ME@db.example.com:5432/callco
CALLCO_TRUST_PROXY=0
```

- PostgreSQL is preferred for production and required for multiple instances sharing the inbox. Use an isolated database and restricted service account. The app creates the `callco_submissions` and `callco_limits` tables and indexes on first use. A deployment operator may run the CLI once to initialize them. The account needs schema usage, table creation and the associated table permissions. Remote connections enforce certificate validation. Configure a trusted CA for private servers. An intentionally local PostgreSQL socket over loopback can use local security settings.
- For a single Node host, omit DATABASE_URL and set `CALLCO_DATA_DIR=/var/lib/callco-inbox` or an equivalent absolute path. Use persistent encrypted storage outside the project, static document roots, cloud-sync folders and temporary volumes. Restrict the directory to the service account using mode 0700 on Unix or an owner-only ACL on Windows. The SQLite file is `inbox.sqlite`. On older supported Node releases the built-in driver emits an experimental warning.
- Without either setting, development uses `~/.callco-bpo`. Production returns HTTP 503 if there is no configured storage. DATABASE_URL takes precedence. Existing records stay in their original store when switching databases.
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

Run `node node_modules/@playwright/test/cli.js test -c checks/playwright.config.ts`. This handler-level test creates a disposable SQLite database, ignores DATABASE_URL and exercises real PDF processing, retries, validation, throttling, private export and deletion. Test the selected production engine, gateway and backup procedure in staging before launch.
