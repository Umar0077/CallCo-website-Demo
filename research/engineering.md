# Engineering research

These are design and implementation recommendations gathered before development. See the project lockfile for installed versions and test results for measured behavior.

## Architecture

- The [Next.js support table](https://nextjs.org/support-policy) lists 16.x as active LTS. Prefer the latest patched stable release with App Router, TypeScript and [Tailwind via PostCSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs). [Node 24 and 26](https://nodejs.org/en/about/previous-releases) are supported LTS runtimes. Pair [React 19](https://react.dev/versions) and matching React DOM with [React Three Fiber 9](https://r3f.docs.pmnd.rs/getting-started/installation). Check peer dependencies when resolving exact patches.
- Send headings, links and editorial copy as HTML. Reserve space for images and the communication core before loading. [Next.js lazy loading](https://nextjs.org/docs/app/guides/lazy-loading) allows WebGL and its dependencies to load separately inside a client component. Keep essential actions usable if the canvas fails.

## Interaction and performance

- Prefer [transforms and opacity](https://web.dev/articles/animations-guide) for moving controls. Avoid animating large blur filters. If using Lenis, [synchronize its frame updates with GSAP](https://github.com/darkroomengineering/lenis#gsap-scrolltrigger) and preserve touch scrolling. Suspend offscreen graphics and use [on-demand rendering](https://r3f.docs.pmnd.rs/advanced/scaling-performance) for scenes at rest.
- Respect [reduced motion](https://motion.dev/docs/react-accessibility) across CSS, scrolling, WebGL and React animations. Skip the intro and parallax for those visitors. Give users a way to stop continuous motion. Supply explicit controls for swiping and alternatives to pressing and holding.
- Check [WCAG 2.2](https://www.w3.org/TR/WCAG22/) for reflow at 320 CSS pixels, 4.5 to 1 contrast for normal text, unobscured focus, error identification and accessible status updates. Aim for 44 CSS pixel touch targets. The AA criterion generally requires 24 by 24 CSS pixels with specific exceptions. Follow the [WAI dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) for menus and lightboxes. Focus inside on open, keep Tab inside, support Escape, show a close button and return focus on dismissal.
- Assess [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile, split by mobile and desktop. Targets are LCP ≤ 2.5 seconds, INP ≤ 200 ms and CLS ≤ 0.1. Lab measurements inform development. Field assessment requires real traffic.

## Inquiry and recruitment data

- Treat forms as public endpoints. Enforce [server validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) including lengths, valid options and consent. Limit request size and submission frequency, reject cross-origin posts, and prevent duplicate writes. Keep credentials in [server-only configuration](https://nextjs.org/docs/app/guides/data-security). Acknowledge receipt only after durable storage or confirmed delivery.
- For [resume uploads](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), allow a narrow format set, cap bytes before parsing and check file contents in addition to extension and declared type. Store under generated identifiers outside the public site. Treat files as untrusted even after signature checks. Scan before staff access and apply an approved deletion schedule.
- Keep [logs](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) limited to operational events and codes. Exclude form bodies, uploaded files, personal contact data and secrets.
