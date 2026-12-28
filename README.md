# CallCo BPO

A Next.js App Router site with TypeScript, Geist, Tailwind and custom CSS. The home page uses an original Three.js headset model with GLSL studio lighting. Capable desktops start the live scene automatically. Touch devices wait for a tap on the headset. Software graphics, data saver and reduced motion use a matching render. Wheel, trackpad and touch input use native browser scrolling. Decorative loops rest during scrolling and while offscreen. CSS timelines, viewport observers, Web Animations and Motion handle section and directory transitions.

The CallCo by Bali Tech wordmark is rendered as inline SVG in `frontend/components/BrandMark.tsx`. The header and mobile menu use a wider arrangement for small sizes. The footer uses the full proportions. The original PNG is preserved in `public/callco.png` for organization metadata. The browser tab uses a simplified crescent in `app/icon.svg`.

Move the pointer over the headset or tap a wave to change its shape. The Spin headset control appears when the 3D renderer is active. The footer motion control saves the visitor’s preference across pages. The site also respects the operating system’s reduced motion setting. The homepage callback has three keyboard-accessible steps. With JavaScript off, visitors can read the full sequence. The mobile menu supports keyboard dismissal.

## Project structure

One Next.js deployment serves the public website and the admin studio. PostgreSQL runs separately. Run the commands below from the repository root.

| Directory | Responsibility |
| --- | --- |
| [frontend/](frontend/) | Public pages, admin screens, components, animations, styles and browser requests |
| [app/](app/) | Next.js routes, layouts and metadata. Page routes pass data to the UI and API routes forward requests to the backend |
| [backend/](backend/) | Authentication, permissions, publishing, media delivery, form processing and PDF validation |
| [database/](database/) | Connection settings, schema, SQL queries, local SQLite support and migration code |
| [shared/](shared/) | Types, validation rules and helpers shared by the UI and backend |
| [content/](content/) | Initial site content and blog articles |
| [scripts/](scripts/) | Operator commands and developer tools |

For example, the admin editor sends changes to `/api/admin/blog`. The route calls [backend/admin.ts](backend/admin.ts) to check the session and validate the article. [backend/cms.ts](backend/cms.ts) saves it through [database/content.mjs](database/content.mjs), which checks the document revision. The public blog route requests only published articles.

Keep database connections, queries and secrets out of UI code. Run `npm run typecheck` to check the full project and the separate frontend dependency boundary. The frontend project includes shared definitions and the site JSON type. Importing backend or database source into that project fails the check.

## Run locally

Use a supported Node.js LTS release with built-in SQLite, preferably Node 24. Install packages from the lockfile and start development from the project root.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). Development without a database configuration saves website edits and submissions in private SQLite files under `~/.callco-bpo`. Use synthetic records locally and leave live Web3Forms and Google settings unset.

## Manage the website

### Public page copy

The editorial draft is [content/site.json](content/site.json). The [copy refresh](content/refresh-copy.ts) compares stored text with [the earlier defaults](content/previous-copy.json) on read. Only unchanged fields get the new copy. It keeps custom text, record order, articles, SEO overrides, phone numbers and vacancies. No database update is needed to preview this release. To adopt an alternative for a custom field, compare the draft with that field in the editor and save only the intended changes. The homepage editor also supplies the About heading and introduction, the team teaser and the closing invitation.

The first number is public for calls and WhatsApp. Additional numbers stay in the editor. About links directly to the three original team reels. Job candidates can compare interests even if the live opening check fails. The public jobs endpoint uses the same approval and deadline rules as the application handler. Existing records lack the publication dates and full job descriptions needed for job structured data, so the site emits no JobPosting entries.

Open `/admin` and sign in through `/admin/login`. Use the sidebar to edit the homepage, services, campaigns, process, gallery, vacancies, career interests, FAQs, company details, phone numbers and social links. **Save changes** publishes the current section. Refresh any already open website tabs to see the changes. Reordering the first three images also changes photos on other pages. A vacancy must be approved and within its deadline to appear on Careers.

The existing administrator is the Super Admin. **Report access** creates and revokes individual read-only reporting accounts. Changing the Super Admin password signs out all sessions. **Form leads** shows recent business inquiries to the Super Admin. Applications and résumés stay in the private operator inbox.

## Marketing and reporting

Follow the [Google Cloud, OAuth and Web3Forms setup guide](research/marketing.md). **Existing PostgreSQL installations must rerun `node scripts/init-postgres.mjs` before switching releases** to add the report account and session tables. Google is optional. The website and SEO controls work while Google is disconnected.

Use **Page SEO** to manage search and social previews, canonical links, schema, robots rules and indexing for public pages and articles. Use **Redirects** for retired URLs, including previous blog slugs. **Campaign links** creates tagged outreach links. **Google tools** connects one shared Google account. **Analytics** shows its reports through CallCo logins.

### Blog

Choose **Blog → New article**. Save a draft with a title and slug, or fill in the summary, introduction and at least one section with a heading and paragraph. Choose an image, upload one or keep the illustration. Use **Preview** before **Publish**. The most recently published or updated article appears first on `/blog`. The public listing, article URL and sitemap update on the next request. Unpublishing moves a post to drafts. Changing a slug breaks links to the previous URL.

### First setup and recovery

Give the app and CLI the same storage configuration. For PostgreSQL, set `DATABASE_URL` or point `DATABASE_URL_FILE` to a private file containing the URL. Run `node scripts/init-postgres.mjs` before first use. Both the CMS and the form inbox use that database. To keep an existing SQLite account and data, follow the [migration guide](research/storage.md#migrate-from-sqlite) before starting the app. Skip account creation if the migration imported an administrator.

For single-host SQLite, leave both PostgreSQL settings empty and set `CALLCO_DATA_DIR` to a persistent owner-only directory outside the project and web root. Never use production storage for tests.

Run `node scripts/admin.mjs create /absolute/private/path/new-login.txt` once using a new filename in an owner-only folder. The command writes a random password to that file. Move it into your password manager and remove the file. To recover access, run the same command with `reset` and a different unused filename. This ends all sessions and keeps the content intact.

Keep private backups of the entire PostgreSQL database or both SQLite files (`website.sqlite` and `inbox.sqlite`). Test restoration separately. Unused uploads remain in the database. The initial content comes from [site.json](content/site.json) and [blog sources](content/blog). The offline `npm run content` command edits only the bundled starting data. Saved or migrated documents take priority across deployments.

## Deploy

1. Use a Node service that supports worker threads and persistent PostgreSQL or a private persistent filesystem. Run from the project root. Deploy the source, package files, public assets, content and runtime scripts together. Exclude local credentials, test outputs and databases. Avoid static export.
2. Configure the environment using [.env.example](.env.example) as a template. Set `SITE_URL` to the final HTTPS origin at **build and run time**. Without it the demo requests no indexing and uses Vercel’s production domain for metadata, falling back to localhost outside Vercel. Production without storage serves the bundled site and rejects writes.
3. Run the commands below from the release directory. Complete [first setup](#first-setup-and-recovery) or migration before running the inbox command. Use your host's service manager to keep the final command running.

   ```sh
   npm ci
   npm run typecheck
   npm run build
   node scripts/init-postgres.mjs  # PostgreSQL deployments
   node scripts/inbox.mjs list
   npm start
   ```
4. Route HTTPS traffic to the service, preserve the public hostname and redirect aliases. Set body and timeout limits at the gateway. Read the [storage and operations guide](research/storage.md) before enabling trusted proxy headers.
5. Restrict inbox access, arrange regular review, scan résumés before opening and schedule `node scripts/inbox.mjs purge` daily. The implemented 90-day retention period needs approval along with the privacy and terms copy. Apply the policy to backups and exports.
6. Check the canonical tags, sitemap, robots, linked contact accounts, map pin and both submissions on the deployed origin. Keep the prior release available for rollback and retain the shared private database.

## Company review

See [company research](research/company.md), [reference review and site map](research/design.md) and [engineering sources](research/engineering.md). Confirm the additional numbers, office unit and directions, inquiry routing, service scope, proposed campaign plan and legal copy. No vacancy is enabled. The supplied logo is unchanged. The workplace images are AI-generated illustrations. Replace them with approved company photos when available.

## Quality checks

See [test notes](research/qa.md) for reproduction instructions and limits. Set `BASE_URL` to the local preview. Run `node scripts/profile-motion.mjs after` to measure scrolling and hover in Chromium. Run `node scripts/poster.mjs --check` to verify a WebGL frame without changing the published image. Omit `--check` to regenerate the fallback after model changes.

For the admin integration test, run a separate local server with an empty, disposable database and a test account created as above. Set `SITE_URL` and `BASE_URL` to the same loopback origin and `CALLCO_ADMIN_TEST_FILE` to the generated test login path. Run `npm test -- tests/admin.spec.ts --project=chromium` separately from the public site tests. This sequence expects initial revisions and writes to the test database.
