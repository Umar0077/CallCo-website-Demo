# CallCo BPO

A Next.js App Router site with TypeScript, Geist, Tailwind and custom CSS. The home page uses an original Three.js headset model with GLSL studio lighting. Capable desktops start the live scene automatically. Touch devices wait for a tap on the headset. Software graphics, data saver and reduced motion use a matching render. Desktop wheel steps glide with Lenis. Precision gestures and touch scrolling use browser inertia. CSS timelines, viewport observers, Web Animations and Motion handle section and directory transitions.

The CallCo by Bali Tech wordmark is rendered as inline SVG in `components/BrandMark.tsx`. The header and mobile menu use a wider arrangement for small sizes. The intro and footer use the full proportions. The original PNG is preserved in `public/callco.png` for organization metadata. The browser tab uses a simplified crescent in `app/icon.svg`.

Move the pointer over the headset or tap a wave to change its shape. The Spin headset control appears when the 3D renderer is active. The footer motion control saves the visitor’s preference across pages. The site also respects the operating system’s reduced motion setting. Hover effects keep the target in place, including the animated primary navigation and gallery. The mobile menu and photo viewer support keyboard dismissal. On browsers without CSS view timelines, static artwork and the copy remain available.

## Run locally

Use a supported Node.js LTS release with built-in SQLite, preferably Node 24. Install packages from the lockfile and start development from the project root.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). Development without a database configuration saves submissions in a private SQLite inbox under the current user's home folder. Use synthetic records locally. No test or live form sends an email.

## Edit the site

Run `npm run content` and follow the private link in the terminal. The [editor guide](research/editor.md) covers jobs, services, campaigns, images, company information, home copy and FAQs. Changes are stored in [content/site.json](content/site.json). Review and rebuild before publishing. Keep all applicant information out of the public content file.

### Blog

The [blog](app/blog/page.tsx) and individual articles are built from [customer care](content/blog/customer-care.ts) and [field guides](content/blog/field-guides.ts). Each entry follows the [Post type](lib/blog.ts) and needs a unique URL slug. The first customer care story is featured. Edit the text in those files and rebuild to update the directory, reading times, article links and sitemap. Map new cover photos by slug in [Cover.tsx](app/blog/Cover.tsx) or use the default waveform illustration.

## Deploy

1. Use a Node service that supports worker threads and persistent PostgreSQL or a private persistent filesystem. Run from the project root. Deploy the source, package files, public assets, content and runtime scripts together. Exclude local credentials, test outputs and databases. Avoid static export.
2. Configure the environment using [.env.example](.env.example) as a template. Set `SITE_URL` to the final HTTPS origin at **build and run time**. Without it the demo requests no indexing and uses Vercel’s production domain for metadata, falling back to localhost outside Vercel. Set `DATABASE_URL` for PostgreSQL or `CALLCO_DATA_DIR` for single-host SQLite. The production server rejects writes if both are absent. Keep private volumes outside the synced website folder.
3. Run the commands below from the release directory. Use your host's service manager to keep the final command running. The CLI initializes tables on first access. On hosts with a secret manager inject the same variables into both processes.

   ```sh
   npm ci
   npm run typecheck
   npm run build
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
