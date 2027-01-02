# Milestone 2 verification — 2 January 2027

Tested the existing Next.js app in `community_project/`. The outer Angular project was not changed. No production deployment was performed.

| Check | Result |
| --- | --- |
| TypeScript (`npm run typecheck`, including clean route type generation) | PASS |
| Automated unit/regression checks (`npm test`) | PASS — 3 existing checks plus 5 CMS/security checks and 2 invitation/email checks |
| Production build (`npm run build`, Next.js 15.5.31) | PASS |
| Fresh database SQL migration and initial-administrator bootstrap (`npm run test:bootstrap`) | PASS — disposable schema created and removed |
| Complete Playwright suite against local production build | PASS — 8/8 regression scenarios, 32.6 seconds |
| Invitation/signup browser suite (`npm run test:invitations`) | PASS — 6/6 scenarios, 20.0 seconds, disposable schema and mocked email |
| Existing public routes | PASS — homepage, 35 original content routes, account and website search: 38/38 HTTP 200 |
| Dependency installation audit | PASS — 0 reported vulnerabilities after patched transitive dependencies were installed |
| Whitespace/conflict check (`git diff --check`) | PASS |

The final browser run used `TEST_BASE_URL=http://127.0.0.1:3003 npm run test:e2e` against the local production build. The development app remains on port 3002. Build output is separate from development output.

## Functional checks completed

- Public Admin Login button, desktop About navigation, keyboard Escape closing, Koha `q` form and repository `query` form destinations.
- Anonymous redirects from `/admin`; unauthorized API reads and writes; rejection of cross-origin login/mutation requests.
- Editor/publisher/administrator authorization, including API attempts to publish, unpublish, restore, delete and manage accounts without the required role.
- Real UI login, draft page creation, form validation, content preview, publishing and public rendering; draft changes remain private until publishing.
- Immutable revisions, stale-version conflict rejection, restoring a previous revision, navigation ordering, public navigation refresh, unpublishing and typed-confirmation deletion.
- JPEG/PNG/WebP upload pipeline, corrupt-image/SVG/oversized-file rejection, private draft uploads, published-image access and deletion protection for referenced media.
- Repeated-login rate limiting, HttpOnly/SameSite session cookie attributes, logout revocation, deactivation/session revocation, self-account-change protection, audit entries and expired-session rejection.
- All eight About layouts at desktop 1440 px and mobile 390 px; login at desktop/mobile widths; dashboard/editor screenshots and mobile editor overflow check.
- Initial administrator creation uses a supplied environment password, stores a salted hash, rejects missing/short passwords and refuses another bootstrap account once one exists.

Screenshots are in `.local/screenshots/`; the Playwright report is in `playwright-report/`. These local artifacts are ignored by Git. Browser test accounts, pages and files are removed after tests; audit events remain as evidence.

## Source and operational limits

All nine official source pages were fetched successfully. Eight About pages and nine selected official images were imported. Raw HTML inspection recovered text omitted by readable-text extraction on network/location/administrative staff pages. Source evidence, retrieval times, checksums and the import report are preserved locally. See [docs/CONTENT-MIGRATION.md](docs/CONTENT-MIGRATION.md) for the full findings and source URLs.

University review remains necessary for current librarian appointments and spelling, staff/study-leave status, effective opening hours, dated holiday exceptions, missing paraprofessional profiles, detailed branch contacts/accessibility, the undated building plan, archival captions and production image reuse permission. Missing facts were not invented.

External Koha/repository login, availability and transactions were not exercised. Their existing search contracts were verified; those systems and patron authentication were not modified. PDFs are restricted downloads with basic structural checks; an external malware scanning service is not included. Production hosting, TLS, backups and institutional image/content approval are outside this local milestone.


## Invitation-only access update

- The additive `202701020002_invitations` migration is applied locally; the eight published About pages and nine managed media files remain intact.
- The administrator-only `/admin/access-control` page sends, resends and revokes invitations and manages existing roles/access. Direct password assignment through the account API/dashboard has been removed. Editors and publishers cannot manage invitations; security/invitation audit events are restricted to administrators.
- `/admin/signup` unlocks its form only with a valid, emailed invitation. The recipient sets and confirms their own password. The server binds email/role to the invitation and stores a salted password hash. Passwords are never emailed.
- Invitations expire after 48 hours, work once, and store only token hashes. Resending invalidates the previous link. Signup tokens use URL fragments, are removed from browser history, and are sent to the server only in bounded POST bodies.
- Tests covered initial-administrator email bootstrap, editor/publisher signup, uninvited access, email substitution, role tampering, password mismatch, expiry, revocation, resend, repeated/concurrent acceptance, provider failures/retries and revocation when an inviter loses access. Desktop/mobile signup and Access Control layouts were checked and captured.
- All six invitation browser tests ran against the production build in a disposable PostgreSQL schema with a locally preloaded Resend mock. The schema and test inbox were removed afterward. No real email was sent by the test suite.
- Resend configuration is present in the private local environment. Actual Resend acceptance/inbox delivery has not been verified because the first administrator’s recipient email and display name have not been supplied. At the end of verification, the real database has zero accounts and zero invitations. No initial passwords or default role accounts were created.
- `npm run admin:invite` is the documented first-administrator email command. The existing `npm run admin:create` is retained only as a secure local first-account setup option when email is unavailable.

## First-administrator terminal setup fix

The configured local database contained zero accounts when the reported login problem was inspected. No password or password hash was printed during diagnosis, and no real account was created without an email/name being supplied.

`npm run admin:create` now supports interactive setup: email, name, hidden password entry and hidden confirmation. It generates and saves the hash automatically and refuses to change an existing account. Environment-variable setup remains supported for non-interactive use.

TypeScript checks, unit tests and the production build passed. The bootstrap integration test uses a disposable schema and a real pseudo-terminal to verify hidden entry, password mismatch rejection, successful creation of the ADMIN account, correct password-hash verification and duplicate-account refusal. The test schema was removed afterward.

## Old/new image selection update

Every About image field supports side-by-side old/new image choices, existing-media selection, direct validated image upload, no-image selection and shared draft/public previews. The original and replacement references persist in revision content and are both protected by media foreign keys. Legacy image records retain their current image as the original automatically; no database migration or overwrite of existing pages is required.

Public media authorization now checks active image/document selections on published revisions. A retained, unused replacement stays private unless another published page selects it. Uploading alone does not publish an image.

Validation passed: TypeScript, unit tests, production build and all 9 Chromium regression scenarios (31.7 seconds). The added image scenario covers invalid upload rejection, inline PNG upload, immediate preview, saved/reloaded choices, publishing a replacement, switching back to the original, inactive-image privacy and mobile layout. Test accounts, pages and uploaded files were removed after verification. A mobile screenshot is available at `.local/screenshots/image-picker-mobile.png`.
