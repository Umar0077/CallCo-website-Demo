# CallCo marketing and reporting

## Access and storage

The existing `admin` login is the Super Admin. Under **Report access**, create a separate username and a unique password of at least 15 characters for each report viewer. Deliver credentials privately. Viewers use the normal website login at [CallCo admin](https://callcobpo.com/admin). They can read the selected reports and sign out. They cannot access Google settings, select properties, submit sitemaps, see leads or drafts, edit the site or manage users. Removing an account revokes its sessions. Recreate the account to replace its password.

Before a PostgreSQL upgrade run `node scripts/init-postgres.mjs` with the same connection as the app. This adds the report account and session tables without replacing the original administrator. Marketing settings use a versioned `marketing` document in the website database. Concurrent saves from stale tabs are rejected. The separate `google-oauth` document stores the encrypted refresh token. The app retrieves current report data on demand and does not store it in the CMS.

## Google Cloud setup

1. In [Google Cloud](https://console.cloud.google.com/), use a dedicated project and enable the **Google Analytics Admin API**, **Google Analytics Data API** and **Google Search Console API**. Tag Manager uses the published web container and needs no management API.
2. In Google Auth Platform, complete branding, support contact, authorized domains, the site homepage and privacy policy. Set an appropriate audience. For an external project in Testing, add the website owner as a test user. Move to Production and complete any verification required by Google for sustained access. Testing grants can expire.
3. Under Data Access, request `https://www.googleapis.com/auth/analytics.readonly` for [listing GA4 properties](https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/accountSummaries/list) and [reading reports](https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart-client-libraries). Request `https://www.googleapis.com/auth/webmasters` for Search Console and [sitemap submission](https://developers.google.com/webmaster-tools/v1/sitemaps/submit). The Google account must already have access to the intended properties.
4. Create an OAuth 2.0 client of type **Web application**. Register exactly `https://callcobpo.com/api/admin/google/callback` as an authorized redirect URI. On another deployment use its exact `SITE_URL` origin plus `/api/admin/google/callback`. Preserve the public Host header and HTTPS, avoid aliases and exclude the callback query string from server, proxy and monitoring logs.
5. Configure the server variables below and restart the app. Never put secrets in Git, public client variables, CMS fields, screenshots or frontend code.

| Setting | Server configuration |
| --- | --- |
| `SITE_URL` | Canonical HTTPS origin at build time and run time, without a subpath |
| `GOOGLE_CLIENT_ID` | OAuth web client ID |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret |
| `GOOGLE_TOKEN_KEY` | Separate, persistent random 32-byte key in standard base64. Generate once in a private secret store, for example with `openssl rand -base64 32` |

Each GOOGLE variable can instead use a suffix of `_FILE` with an absolute path outside the project and public web root. Use owner-only files, mode 0600 on Unix. Direct variables take precedence. Keep a private backup of the encryption key separate from the database. Disconnect before changing the key, client or origin, then reconnect. Losing the key requires a fresh grant.

## Connect once for the website

1. The Super Admin opens **Marketing → Google tools**. Until server configuration is complete the page shows **Not Connected** and setup help. Save the Search Console verification tag if the property uses HTML verification. For a URL-prefix property use `https://callcobpo.com/` and click Verify in [Search Console](https://search.google.com/search-console). Leave the tag in place. Domain properties use DNS verification. A saved tag alone does not prove ownership.
2. Select **Connect Google**. Authorize both permissions in the owner's browser. The [web OAuth flow](https://developers.google.com/identity/protocols/oauth2/web-server) uses a time-limited, session-bound state, PKCE and offline access. The server exchanges the code, encrypts the refresh token using AES-256-GCM and refreshes access automatically for API calls. API credentials and tokens never appear in the dashboard.
3. Choose a dedicated GA4 property for this website and the matching Search Console property, then save. **Refresh status** reads Google's current permissions. **Verified owner** requires Google's owner role. **Property access** means delegated access. Reporting uses the property's web streams, so other sites sharing the same property can affect totals.
4. Use **Submit sitemap** for [sitemap.xml](https://callcobpo.com/sitemap.xml) with sufficient Search Console permissions. Monitor processing in Google. A successful submission does not guarantee indexing.
5. **Analytics** shows visitors, page views, sessions, top source/medium pairs, devices and countries. Search data includes clicks, impressions, CTR, average position and top queries. The 7, 28 and 90 day windows end yesterday. Analytics follows the property timezone. Search Console uses finalized Pacific-time data and may omit recent dates and private queries. Reports distinguish missing access from a successful result with no traffic.
6. **Disconnect** ends local access and requests revocation at Google. Revocation can affect other clients in the same Google project. If Google cannot confirm revocation, remove the grant from the owner's Google account. Disconnecting retains the saved IDs, verification tag and SEO settings. New page loads stop loading analytics while disconnected. If access is revoked outside CallCo, refresh status to detect it.

## GA4 and Tag Manager

Choose one method under **Google tools**. Keep tracking off until the stream and privacy settings have been reviewed. Use **Enable tracking after visitor consent** and save. With a connected account, public pages offer opt-in and withdrawal through **Analytics settings** in the footer. The admin area never loads measurement tags. CallCo omits raw query strings, fragments, individual article slugs and form values from its event data. Campaign labels are for the internal inquiry inbox.

- **Direct GA4** uses the web stream measurement ID beginning with `G-` from Analytics → Admin → Data streams. Disable Enhanced Measurement, Google signals and user-provided data collection to prevent duplicate and unintended collection. Confirm a single page view per navigation in Realtime.
- **Google Tag Manager** uses a dedicated published web container ID beginning with `GTM-`. Configure a single Google tag for that stream on Initialization. Use `send_page_view=false`, `allow_google_signals=false`, `allow_ad_personalization_signals=false`, `cookie_domain=none`, and `cookie_expires=7776000`. Require analytics consent. Keep the GA4 settings above. Review container publishing permissions carefully.
- Create [data layer variables](https://developers.google.com/tag-platform/tag-manager/datalayer) for `page_location`, `page_title`, `page_referrer` and `method`. Use the page variables for the Google tag and map the variables to the GA4 Event tag. Set its name to `{{Event}}` with a [Custom Event trigger](https://support.google.com/tagmanager/answer/7679219) matching `^(page_view|generate_lead|job_application_submit|contact_click)$`. Use no additional snippets, automatic history, form or click triggers, third-party pixels or custom HTML. The site limits the container to Google analytics tags and required variables. Verify consent, single events and withdrawal after publishing.

## SEO and outreach

**Page SEO** covers public pages and published articles. Focus keywords are private editorial notes. Search engines can choose different snippets. Use a canonical for the original URL of duplicated content. A noindex directive requires crawl access and takes precedence over a crawl block. Review **Robots & sitemap** and [robots.txt](https://callcobpo.com/robots.txt) after editing. Only eligible public canonical URLs appear in the generated sitemap. Prefer a temporary redirect while testing a retired path. Browsers can cache permanent redirects. After a blog slug change, review the new path's SEO fields and redirect the old path.

**Campaign links** creates short internal links with source, medium and campaign labels. Use public labels without personal data. In the same tab validated labels accompany a subsequent contact inquiry. **Form leads** excludes Careers inquiries, job applications, uploaded files and records at least 90 days old.

## Contact email

Set `WEB3FORMS_ACCESS_KEY` or an owner-only `WEB3FORMS_ACCESS_KEY_FILE` on the server and restart. The recipient is the address registered to that [Web3Forms form ID](https://docs.web3forms.com/getting-started/faq). This is a public form identifier visible to browsers after a successful new contact. It is separate from Google and never required for a database receipt.

The browser requests one email after the contact is saved. Duplicate receipts, spam traps and job applications do not trigger email. A blocked browser request or provider failure can prevent delivery. Check the database inbox regularly. Check the recipient, spam folder and domain restrictions with an authorized test before relying on delivery. [Web3Forms retention](https://web3forms.com/privacy) and mailbox retention are separate from the CallCo database policy.

## Isolated verification

Use a clean disposable database, an admin account generated for testing, and no live credentials. Set `SITE_URL` and `BASE_URL` to `http://127.0.0.1:3095`, `CALLCO_ADMIN_TEST_FILE` to the private test login file and `CALLCO_MARKETING_TEST=1`. Build and start the test server with `node --require ./checks/google-fixture.cjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3095`. This test-only preload intercepts Google API calls. Never preload it on a deployed app. Run the following tests in order on this database. Browser tests intercept outgoing notifications.

```sh
npm test -- --project=chromium tests/analytics.spec.ts
npm test -- --project=chromium tests/admin.spec.ts
npm test -- --project=chromium tests/admin-motion.spec.ts tests/blog.spec.ts tests/forms.spec.ts tests/motion.spec.ts tests/public-data.spec.ts tests/seo.spec.ts tests/site.spec.ts
npm test -- --project=chromium tests/marketing.spec.ts
```
