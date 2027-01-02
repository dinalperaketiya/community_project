# Milestone 2 verification — 2 January 2027

Tested the existing Next.js app in `community_project/`. The outer Angular project was not changed. No production deployment was performed.

| Check | Result |
| --- | --- |
| TypeScript (`npm run typecheck`, including clean route type generation) | PASS |
| Automated unit/regression checks (`npm test`) | PASS — 3 existing checks plus 5 CMS/security checks |
| Production build (`npm run build`, Next.js 15.5.31) | PASS |
| Fresh database SQL migration and initial-administrator bootstrap (`npm run test:bootstrap`) | PASS — disposable schema created and removed |
| Complete Playwright suite against local production build | PASS — 8/8 scenarios, 26.7 seconds |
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
