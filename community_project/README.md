# SUSL Library — Milestone 2

[Milestone 4 implementation and verification report](docs/MILESTONE-4-IMPLEMENTATION.md) describes the additional CMS sections, source review and local import.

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

Create only the first administrator using a private email invitation. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in your private `.env`, using a sender authorized by your Resend account. `APP_ORIGIN` is the base address for emailed signup links; use the address recipients can access. The prepared local workspace uses `http://localhost:3002`.

```bash
export ADMIN_EMAIL='your-approved-address@lib.sab.ac.lk'
export ADMIN_NAME='Your name'
npm run admin:invite
unset ADMIN_EMAIL ADMIN_NAME
npm run dev -- --port 3002
```

The recipient opens the emailed link, enters their name, chooses and confirms their own password, then signs in at `/admin/login`. No initial password is needed or emailed. The command refuses to bootstrap an administrator once any account exists. Before signup, run it again with the same email to resend the first invitation; the old link stops working.

For direct first-administrator setup, run `npm run admin:create` from this directory in an interactive terminal. It asks for the email and name, then asks for a new password and confirmation with hidden entry. It saves the password hash automatically; no manual hashing, SQL or database password is needed. The command refuses to change existing accounts and revokes any pending bootstrap invitation. After success, sign in at `/admin/login` using the exact email and original password you entered.

For non-interactive setup, the same command accepts `ADMIN_EMAIL`, `ADMIN_NAME` and `ADMIN_PASSWORD` environment variables. Passwords must be 14–256 characters. Never share a password in chat/email or commit it to environment files.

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
- **Publisher:** editor privileges plus publish/unpublish, restore, delete pages/unused files, edit media metadata, review sources and view content audit logs.
- **Administrator:** publisher privileges plus send/revoke invitations, change other users’ roles and deactivate accounts. Self-demotion/deactivation is blocked. Only administrators can view account, sign-in and invitation audit events.

Passwords use salted Node.js scrypt hashes with explicit N=32768, r=8, p=3 parameters and independent 32-byte salts. Sessions use random 256-bit tokens, hashed in PostgreSQL, with an eight-hour expiry. Cookies are HttpOnly, SameSite=Strict and Secure when the approved sign-in origin uses HTTPS. Local HTTP on localhost is supported; use HTTPS for a deployed environment. Logout revokes the current session. Role/access changes revoke all sessions for that account; every request also checks the current role and active status.

Every admin API GET and mutation verifies the server-side session and role. Enquiries, sign-in, sign-out, invitation acceptance and administrative writes share the same origin check. Keep `APP_ORIGIN` set to the canonical address for emailed invitations. When it is a loopback address, the browser can submit from the actual loopback hostname and port serving its page. For additional deployed or preview addresses, list the exact origins in `APP_ALLOWED_ORIGINS`, separated by commas. Use HTTPS aliases for an HTTPS site. Requests from a different page origin are blocked. PostgreSQL rate limits apply to account sign-in attempts (5/15 minutes), client attempts (50/15 minutes), and administrative writes (200/15 minutes). With `TRUST_PROXY=false`, client limiting uses a shared bucket to prevent spoofed forwarded headers. Enable trusted proxy mode only behind a proxy that strips client-supplied forwarding headers and sets its own. Limits persist across application restarts and across processes.

Audit history includes sign-in failures/successes, logout, content actions, media changes, source reviews account changes, invitation delivery/revocation and completed signups. It contains no passwords or raw session tokens. The CMS API cannot edit or delete audits. Database operators remain responsible for access controls and backups.

## Choosing old or new images

Open **About pages**, edit a page and expand its content section. Every image field now has **Use old system image** and **Use new image** choices with previews. Existing images become the old image automatically. You can choose an imported official image from the old-image list or choose a replacement already in the media library.

Use **Upload a new image here** to upload directly from the editor. Enter alternative text and a permission/rights record, then select **Upload and use new image**. JPEG, PNG and WebP files up to 5 MB use the existing validated media pipeline. A successful upload selects the new image immediately; you can switch back to the old one before or after saving. Both image references are retained in each saved revision, so reloading the editor keeps both choices. **Show no image** hides it without discarding either choice.

Select **Save draft**, preview, and **Publish** to change the public website. Uploading alone does not publish a file. Stored alternatives are retained for switching and revision history; public media access requires an active image/document selection on a published page. An alternative used by another published page remains available through that page.

## Invitation-only access control

Only administrators can open `/admin/access-control` or use its APIs. The old `/admin/users` address redirects to this page. Editors and publishers cannot invite anyone or grant themselves a role. Existing content permissions remain unchanged.

1. Sign in as an administrator and open **Access control**.
2. Enter a recipient’s email, optional name and assigned role (Editor, Publisher or Administrator), then select **Send invitation**.
3. The email links to `/admin/signup`. Only a valid invitation unlocks the signup form; entering an uninvited email cannot create an account.
4. The recipient confirms their own password and signs in normally. The role and email come from the invitation stored on the server. Administrators cannot assign passwords through the dashboard or account API.

Invitations last 48 hours and work once. **Resend** rotates the random token and invalidates the old link. **Revoke** invalidates it immediately. Expired, revoked, previously accepted and failed-delivery invitations cannot create an account. Password mismatch, email substitution and role injection are rejected on the server. Concurrent acceptance creates at most one account.

Invitation tokens are random 256-bit values; only SHA-256 hashes are stored in PostgreSQL. Tokens travel in the emailed URL fragment, are removed from browser history as the page opens, and are submitted in POST bodies rather than request URLs. Signup uses `Referrer-Policy: no-referrer`, no-store responses, origin checks and persistent rate limits. Passwords retain the existing salted scrypt hashing.

The Resend API is called only by the server, using `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Keys are never returned to the browser or logged. Resend acceptance is recorded as **email sent**; final inbox delivery depends on the provider and recipient. Failed sends leave a visible failed invitation with a resend action instead of silently granting access. Provider error payloads are not exposed. No public email-preview or unrestricted signup endpoint is provided. Disabling/demoting an administrator revokes their pending invitations as well as their sessions.

New Contact and Feedback submissions are saved before an acknowledgement is sent through the same Resend account. The reply address is the published library contact email. Administrators can see provider acceptance and retry unsuccessful sends in the Enquiry Inbox. Configure `RESEND_FROM_EMAIL` with a verified sender authorized to email library users. Earlier enquiries retain their records without an automatic acknowledgement.


Resend integration follows the [send-email API](https://resend.com/docs/api-reference/emails/send-email) and [idempotency guidance](https://resend.com/docs/dashboard/emails/idempotency-keys). The integration uses the built-in server fetch API, with no additional mail SDK dependency.

## Media and source migration

See [docs/CONTENT-MIGRATION.md](docs/CONTENT-MIGRATION.md) for provenance and unresolved issues. Managed media bytes live **outside `public/`**, under `MEDIA_ROOT`; records retain alternative text, original filename, size, source URL and permission notes. Public media access requires an active image/document selection on a currently published revision. Unpublished uploads and media referenced only by drafts/history require administrator authentication.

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
npm run test:invitations # Isolated database + local mocked Resend; sends no real emails
```

The browser suite creates temporary random-password test accounts, verifies roles and the full publishing/upload workflow, checks the original routes and desktop/mobile layouts, then removes its accounts/content/files. Run it against a **local test database only**; it records test actions in audit history. Set `CHROME_PATH` for a different Chromium installation and `TEST_BASE_URL` to the actual test server address. Screenshots are written to `.local/screenshots/`. See [TEST-RESULTS.md](TEST-RESULTS.md) for actual results.

Prisma schema and versioned SQL migrations are in `prisma/`. The `ContentSection` model uses a closed enum and discriminated Zod payload schemas for revision-owned staff profiles/categories, timeline events, branch libraries, hours/holiday exceptions, vision/mission, messages, locations/buildings, image galleries and documents. These structured entities belong to revisions so editing an item never leaks an unpublished change. `MediaUsage` provides database-enforced media references. `AboutPage` holds separate draft/published pointers; navigation and SEO belong to the revision.

Optional maintenance: `npm run db:prune` removes expired sessions and old rate-limit windows. It does not remove audit logs, revisions or media.

`npm run test:invitations` starts the production build on an available local port, applies migrations to a disposable PostgreSQL schema, preloads a mail mock only into that test process, exercises invitation/bootstrap/signup/access control in Chromium, then drops the schema and removes its test inbox. Run `npm run build` first. The application itself contains no test-mail bypass. Real delivery is verified only when sending an invitation to a supplied, authorized recipient.




..........................
node -e '
require("@next/env").loadEnvConfig(process.cwd());
const { PrismaClient } = require("@prisma/client");
const { createInterface } = require("node:readline/promises");
const { z } = require("zod");

const db = new PrismaClient();
const prompt = createInterface({ input: process.stdin, output: process.stdout });

(async () => {
  const email = z.email().parse(
    (await prompt.question("Admin email: ")).trim().toLowerCase()
  );
  const name = z.string().trim().min(1).max(120).parse(
    await prompt.question("Admin name: ")
  );
  const passwordHash = z.string()
    .regex(/^scrypt:32768:8:3:[a-f0-9]{64}:[a-f0-9]{128}$/)
    .parse((await prompt.question("Paste generated hash: ")).trim());

  await db.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(97002)`;

    if (await tx.administrator.count()) {
      throw new Error("An account already exists. Use Access Control.");
    }

    const admin = await tx.administrator.create({
      data: { email, name, passwordHash, role: "ADMIN", active: true }
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "BOOTSTRAP_ADMINISTRATOR",
        entityId: admin.id,
        detail: "Initial administrator created through terminal"
      }
    });

    await tx.invitation.updateMany({
      where: { bootstrap: true, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  });

  console.log("Administrator created successfully.");
})()
.catch(error => {
  console.error(error.message);
  process.exitCode = 1;
})
.finally(async () => {
  prompt.close();
  await db.$disconnect();
});
'