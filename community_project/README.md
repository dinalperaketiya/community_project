# SUSL Library — Milestone 2

The existing Next.js project is in this directory. The parent directory’s Angular prototype is preserved. The maroon, gold and white public site, existing page addresses, Koha GET search and repository search remain in place. Nothing writes to Koha or stores patron credentials.

## Local setup

Requires Node.js 20.9+, npm, PostgreSQL 16+ and Python 3 for public source capture. Run commands **inside `community_project/`**.

```bash
npm ci
cp .env.example .env
```

Set `DATABASE_URL` to a PostgreSQL database you own, `APP_ORIGIN=http://localhost:3002` and `MEDIA_ROOT=.local/media`. `.env` and `.local/` are ignored by Git. Keep the environment file private (`chmod 600 .env`). No working credentials are shipped.

If using Docker, set a strong `POSTGRES_PASSWORD` in your private environment, then run `docker compose up -d db`. Compose exposes PostgreSQL on **127.0.0.1:55432** only. Use the same username, password and database in `DATABASE_URL`.

```bash
npm run db:generate
npm run db:migrate
npm run content:fetch
npm run content:import          # Creates drafts; preserves existing CMS pages
```

For this local staging milestone, `npm run content:import -- --publish` publishes the carefully summarized source migration. This is an explicit CLI publishing action; review all source issues in the dashboard before production use. The current workspace has these staging summaries imported and published. Re-running imports never overwrites edited pages or source-review decisions.

Create the first administrator with **your own** email, name and password. The password is read from an environment variable, never from a command argument or frontend code. In Bash:

```bash
export ADMIN_EMAIL='your-approved-address@lib.sab.ac.lk'
export ADMIN_NAME='Your name'
read -rs -p 'Initial administrator password (14–256 characters): ' ADMIN_PASSWORD
export ADMIN_PASSWORD
npm run admin:create
unset ADMIN_PASSWORD ADMIN_EMAIL ADMIN_NAME
npm run dev -- --port 3002
```

Open http://localhost:3002/admin/login. The command refuses to run once any administrator exists. Create further accounts, revoke access and reset passwords in **Administrators**. No default administrator or password is created by installation or content import. There is no public self-registration or email password-reset service.

The current workspace uses an isolated local PostgreSQL 16 cluster in `.local/postgres`, listening on port 55432, with a generated password held only in the ignored `.env`. If that local database is stopped, restart it from this directory:

```bash
/usr/lib/postgresql/16/bin/pg_ctl -D .local/postgres -l .local/postgres.log -o '-p 55432 -k /tmp -h 127.0.0.1' start
```

This command applies only to the prepared workspace; fresh installations can use their own PostgreSQL service or the Compose setup above.

## Editing and publishing

Use `/admin` → **About pages**. Edit page details, SEO, navigation order and structured content. Add, remove and move sections and the rows inside them. All staff categories/profiles, messages, vision/mission, dates, branch details, regular/counter hours, dated holiday exceptions, locations/building details, galleries and documents are editable through labeled forms. No JSON or source-code editing is required.

**Save draft** records an immutable revision. **Preview draft** renders the same content components as the public site, including unsaved changes, inside the authenticated dashboard. **Publish** points the public page at the saved revision. Saving further edits does not change the published page or its navigation. **Restore** selects a historical revision as the draft; publish it when ready. Unpublishing hides the page and its About navigation link. Deletion requires typing the page address and deletes its revisions. Concurrent stale edits return a conflict instead of overwriting newer changes.

The public top-right button is **Admin Login**. `/account` remains the separate Koha patron landing page. Search forms retain the original authoritative Koha/repository endpoints and parameter names. External services were not modified.

## Roles and security

- **Editor:** read the CMS, save drafts, upload media, preview and read source findings.
- **Publisher:** editor privileges plus publish/unpublish, restore, delete pages/unused files, edit media metadata, review sources and view audit logs.
- **Administrator:** publisher privileges plus create accounts, change other users’ roles, deactivate accounts and reset passwords. Self-demotion/deactivation is blocked.

Passwords use salted Node.js scrypt hashes with explicit N=32768, r=8, p=3 parameters and independent 32-byte salts. Sessions use random 256-bit tokens, hashed in PostgreSQL, with an eight-hour expiry. Cookies are HttpOnly, SameSite=Strict and Secure when `APP_ORIGIN` is HTTPS. Local HTTP on localhost is supported; use HTTPS for a deployed environment. Logout revokes the current session. Role/access/password changes revoke all sessions for that account; every request also checks the current role and active status.

Every admin API GET and mutation verifies the server-side session and role. Login, logout and all mutations also require an exact `Origin` match with the configured `APP_ORIGIN`. PostgreSQL rate limits apply to account sign-in attempts (5/15 minutes), client attempts (50/15 minutes), and administrative writes (200/15 minutes). With `TRUST_PROXY=false`, client limiting uses a shared bucket to prevent spoofed forwarded headers. Enable trusted proxy mode only behind a proxy that strips client-supplied forwarding headers and sets its own. Limits persist across application restarts and across processes.

Audit history includes sign-in failures/successes, logout, content actions, media changes, source reviews and account changes. It contains no passwords or raw session tokens. The CMS API cannot edit or delete audits. Database operators remain responsible for access controls and backups.

## Media and source migration

See [docs/CONTENT-MIGRATION.md](docs/CONTENT-MIGRATION.md) for provenance and unresolved issues. Managed media bytes live **outside `public/`**, under `MEDIA_ROOT`; records retain alternative text, original filename, size, source URL and permission notes. Public media access requires a reference from a currently published revision. Unpublished uploads and media referenced only by drafts/history require administrator authentication.

Uploads accept JPEG/PNG/WebP images and PDF documents, maximum 5 MB. Images are decoded, limited to 20 megapixels, resized to fit 2000×2000, stripped of embedded metadata and converted to WebP. Invalid/animated images and SVG/HTML are rejected. PDFs must have a PDF signature and end marker and are served as downloads with a restrictive sandbox policy. PDF signature checks are not malware scanning; add an institution-approved scanner if accepting documents from less trusted users. Only authorized library staff can upload. Files referenced by any historical revision are retained; unused files can be deleted with confirmation. Alternative text and rights records can be edited by publishers.

Back up PostgreSQL **and** `MEDIA_ROOT` together. Source evidence and import reports in `.local/sources/` and `.local/import-report.json` are local review artifacts, not public files. `content/about-migration.json` is the curated bootstrap data; public About rendering reads only PostgreSQL. Existing non-About content remains in `content/site.ts`.

## Verification and production build

```bash
npm run typecheck
npm test
npm run build
npm run start -- --port 3002
```

Stop the development server before starting the production server on the same port. Builds use `.next-production/`, independently of the development `.next/` directory. No production deployment is performed.

With the local server running and the migrated PostgreSQL database available:

```bash
npm run test:bootstrap  # Fresh migration + initial administrator in a disposable schema
npm run test:e2e
```

The browser suite creates temporary random-password test accounts, verifies roles and the full publishing/upload workflow, checks the original routes and desktop/mobile layouts, then removes its accounts/content/files. Run it against a **local test database only**; it records test actions in audit history. Set `CHROME_PATH` if Chromium is not `/opt/google/chrome/chrome`, and `TEST_BASE_URL` if the port differs (the server’s `APP_ORIGIN` must match). Screenshots are written to `.local/screenshots/`. See [TEST-RESULTS.md](TEST-RESULTS.md) for actual results.

Prisma schema and versioned SQL migrations are in `prisma/`. The `ContentSection` model uses a closed enum and discriminated Zod payload schemas for revision-owned staff profiles/categories, timeline events, branch libraries, hours/holiday exceptions, vision/mission, messages, locations/buildings, image galleries and documents. These structured entities belong to revisions so editing an item never leaks an unpublished change. `MediaUsage` provides database-enforced media references. `AboutPage` holds separate draft/published pointers; navigation and SEO belong to the revision.

Optional maintenance: `npm run db:prune` removes expired sessions and old rate-limit windows. It does not remove audit logs, revisions or media.
