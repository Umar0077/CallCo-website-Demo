# Release checks

Tests run against the production build on a loopback address using Node 24, Next.js 16 and the committed lockfile. The production preview uses an isolated temporary SQLite inbox. Use synthetic test data there. It is separate from the development inbox and unsuitable for real applications.

## Local results

The production build and TypeScript check passed. All 45 browser checks passed across Chromium, Firefox and WebKit, including the rerun of the three wordmark checks after the header selector was narrowed to exclude the copy inside the mobile menu. The suite checks the new logo, adaptive rendering, the footer motion control, scrolling, stable hover targets, campaign highlights, process step interactions, Services artwork, the careers banner, gallery controls, navigation highlights, mobile menus and forms.

A separate check in Chromium and WebKit confirmed that the seven looping animations in the Services hero paused when it left the viewport. The offline Chromium WebGL fixture captured the headset mid-turn and then switched back to the poster under sustained software rendering load. This fixture does not measure performance on a physical GPU.

The process connectors follow the reader's position in browsers that support CSS view timelines. Other browsers keep all steps visible with static connectors. The operating system's reduced motion setting takes priority over the footer control.

The navigation was checked in Chromium from 320 to 3840 pixels, including at 3840 × 2160. The compact bar kept links and buttons separated at all 13 widths. The glass surface uses a translucent gradient and a bounded backdrop blur, with a solid gradient fallback. The active page stays marked while the highlight travels between links. The mobile menu closes with the close toggle, Escape, a page change or a switch to desktop layout.

## Scrolling and hover

The initial scrolling optimization was measured at 1440 × 900 in headless Chromium before the later card and timeline changes. The preview previously ran live WebGL on the test machine's software renderer. It now uses the matching headset image there and keeps live 3D available on capable devices.

| Interaction | Previous median | Updated median | Previous 95th percentile | Updated 95th percentile |
| --- | ---: | ---: | ---: | ---: |
| Scroll through the hero | 67 ms | 17 ms | 83 ms | 17 ms |
| Move across the main button | 67 ms | 17 ms | 83 ms | 17 ms |

After the visual updates, a separate run of the extended script at the same resolution measured 17 ms median and 17 ms at the 95th percentile for each of the 12 interactions. It covered the homepage hero, service cards, campaign list, process, reasons, recruitment banner, gallery, glass navigation and Careers portrait, including wheel scrolling on Home and Careers. The final adjustments confined live blur to the compact header, limited pointer parallax on the fallback render to the headset area, and moved the portrait orbits on entry and scroll.

With the updated wordmark and reactive waves, switching the two voice meters to CSS bars reduced layout passes during the hero button test from 49 to zero and during hero scrolling from 73 to 13. The final headless Chromium run with the poster recorded 17 ms median frame intervals across the 12 interactions. The 95th percentile reached 50 ms during hero scrolling and the recruitment button hover. The service card hover and scroll both recorded 17 ms at the 95th percentile.

These results measure animation scheduling on one machine. They do not establish the frame rate on other devices. The 4K check evaluated layout only. Check the deployed page with a physical mouse, trackpad and touch screen.

## Initial release checks

The SQLite handler and content editor checks passed. The automated axe scan found no violations under the selected WCAG rules on the eight routes. Manual review is still useful, especially with assistive technology and real phones.

Lighthouse 13.9.0 measured the homepage on the local production server using the mobile profile. These historical results predate the scrolling and hover update. The configured origin was the local preview, with indexing enabled for the SEO audit.

| Test condition | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Headless Chrome, other browser tests stopped | 67 | 100 | 100 | 100 | 2.6 s | 0 | 2,100 ms |
| Software rendering diagnostic | 73 | 100 | 100 | 100 | 2.9 s | 0 | 990 ms |

The performance goal of 90 and LCP goal of 2.5 s remain unmet in these runs. The normal run contained a long browser task with no script attribution near first paint. Rendering configuration affected the results. A run during heavier system load scored 58. Improvements during development included responsive image sizing, deferring WebGL on touch screens, reserving intro image space, pausing offscreen effects and replacing desktop scroll dependencies on mobile with native scrolling and viewport-based reveals. Recheck on the deployed origin, trace the initial render on real Android hardware and collect field LCP, CLS and INP. Total blocking time measures lab behavior and cannot establish field INP.

## Reproduction

Install dependencies with `npm ci` and browsers with `npx playwright install chromium firefox webkit`. Type-check using `npm run typecheck`. Run the isolated server and editor tests from the project root.

```sh
node node_modules/@playwright/test/cli.js test -c checks/playwright.config.ts
node scripts/content-test.mjs
```

The editor test copies the editor files and site data into a temporary fixture. Add `--browser` when Google Chrome is installed to verify saving edits in the browser too.

For browser tests use a fresh directory outside this project, clear DATABASE_URL and ensure no live credentials or .env files are in use. These PowerShell commands start a local test instance.

```powershell
$env:SITE_URL = 'http://127.0.0.1:3082'
$env:DATABASE_URL = ''
$env:CALLCO_DATA_DIR = Join-Path $env:TEMP ('callco-smoke-' + [guid]::NewGuid())
npm run build
npm start -- -H 127.0.0.1 -p 3082
```

In another terminal, run the browser suite and the screenshot and accessibility checks.

```powershell
$env:BASE_URL = 'http://127.0.0.1:3082'
npm test
node scripts/profile-motion.mjs after
node scripts/poster.mjs --check
node scripts/audit.mjs
```

The suite tests a known editorial fixture. Update the expected links, role names, taxonomy and counts when changing content. Clear the test instance and its synthetic database when finished. Rebuild for the production origin before going live.

## Coverage

- All eight public routes render. The browser suite checks titles, descriptions, canonical paths, structured navigation, in-page anchors, the sitemap, robots, contact protocols and external link targets. It exercises phone, tablet, laptop and desktop widths. The mobile menu and gallery use native dialogs with keyboard dismissal and focus restoration.
- Campaign search, category filtering, reset and inquiry prefill are tested. The career directory uses saved preferences, role selection, hold-to-clear, general interest and résumé submission. No unverified vacancy was seeded into public content.
- The form tests simulate a failed inquiry request, retry with the same ID, check loading and confirmation, and save a real synthetic inquiry and application. A generated PDF passes the server parser. Invalid content, an active PDF, oversize data, missing consent, repeated writes, origin checks, throttling, export, deletion and expiry have isolated handler tests.
- The editor access checks include token, host and origin validation, stale saves and field validation. Real content remained unchanged during these tests.
- The browser suite uses a stub for the Google iframe to check consent and the expected building query without sending test traffic to a third-party map. Staff must check the entrance and live map pin. No calls, emails or WhatsApp messages were sent. Social profiles can require login.
- PostgreSQL and public hosting were unavailable. Run the submission and recovery checks on a private staging installation before enabling recruitment. A local audit cannot establish real-user Core Web Vitals or legal compliance.
