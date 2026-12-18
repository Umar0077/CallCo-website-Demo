# CallCo content editor

## Editing a site copy

1. On a trusted computer with the website source and Node.js 22.13 or newer, run `npm run content` from the project folder. Keep the terminal open.
2. Open the private link printed in that terminal on the same computer. The page clears the token from the address bar. To reopen or refresh the editor, use the original terminal link again. Keep that link private.
3. Choose a section. You can add, reorder and remove entries. Edits survive switching sections in the same tab. **Save changes** validates all sections and updates [content/site.json](../content/site.json). A save conflict preserves your edits on screen. Copy them somewhere safe before reopening the link to review the newer file.
4. Check the local site with `npm run dev`. Review the changed JSON and any new images, run the project checks, then rebuild and redeploy through the normal release process. A local save has no effect on the live site until deployment.
5. Stop the editor with Ctrl+C. Use version control or a backup of the content file and images to revert changes if necessary.

## Publication checks

- **Vacancies** generate a permanent reference automatically. Confirm the title, location, shift, arrangement, experience and category. Add pay only when confirmed. Tick the publication box only after approval. The directory shows verified roles through the deadline using Pakistan time. Leave the deadline blank for a role with no closing date. Uncheck or remove closed roles and redeploy. Keep general roles in **Career interests**.
- **Company** stores contact and location information. The first entry under **Phone numbers** controls the main call and WhatsApp links. Verify every destination before release. Use direct profile URLs without tracking parameters.
- **Images** require at least three entries. Put approved WebP, AVIF, PNG or JPEG files in `public/images`, with simple filenames containing letters, numbers, underscores or hyphens. Enter paths such as `/images/team.webp` and supply descriptive alternative text. Preview the first three photos across the homepage, Careers, Services and About pages.
- **Services**, **Campaigns**, **Homepage**, **Process** and **Careers FAQ** share content across pages. Check phone and desktop widths after editing headings. Service links use list order. Keep campaign availability and recruitment status separate.

## Access and checks

Treat every saved field as public. Unchecked vacancies may still be present in browser assets. Keep private drafts, credentials and applicant information outside the content file. This editor binds only to the loopback address, uses a fresh token per process, checks the host and origin, and restricts writes to the content file. Run one editor at a time. Never proxy it to a public server or forward its port. The [OWASP request forgery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) explains why origin checks and a request token are used together.

Run `node scripts/content-test.mjs` for access, validation and save checks on a temporary copy. With the project’s development dependencies and Google Chrome installed, `node scripts/content-test.mjs --browser` also checks editing and saving a vacancy in Chrome.
