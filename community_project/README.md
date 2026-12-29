# SUSL Library — Frontend milestone 1

Standalone Next.js App Router project, designed for the Sabaragamuwa University of Sri Lanka library. This is a staging prototype, not a production university site.

## Run locally / in Codex
Requires Node.js 20.9+ (Node 22 LTS recommended).

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Run `npm run build`, `npm run typecheck` and `npm test` for verification.

## What is included
- Responsive maroon, gold and white public website, accessible menu, homepage and 35 information pages, website search, and patron account landing.
- Centralized typed content registry: `content/site.ts` (navigation, page records, hours, contact, featured links, highlights, hero imagery and FAQ).
- Distinct presentation components in `components/`, styles in `app/globals.css`, and a generic dynamic information page.
- Search integration with the existing publicly published GET actions: catalogue `q` and repository `query`. These redirect to the authoritative systems instead of inventing records or availability.
- Secure login configuration placeholder. No passwords, database credentials, user accounts or mock borrowing transactions are handled by this website.

The official existing website currently publishes HTTP URLs for the catalogue and repository search. Only non-sensitive searches should be submitted to those endpoints. Verify HTTPS availability and replace the public endpoints with approved HTTPS URLs before production. Configure `NEXT_PUBLIC_KOHA_LOGIN_URL` only after confirming the HTTPS patron-login URL with the university. Direct secure patron sign-in is intentionally not enabled by default. Nothing is changed in existing Koha.

## Content sources and limitations
Public source pages: https://www.sab.ac.lk/lib/ and the exact published information pages referenced in each content record. Copy has been rewritten, not wholesale cloned. Library opening hours and undergraduate borrowing entitlements reflect the published pages and should be reviewed by library staff. Official header imagery and campus banner were downloaded from the public SUSL website for this staging prototype. Obtain library approval for production usage; originals are at https://www.sab.ac.lk/lib/sites/default/files/unnamed.png and https://www.sab.ac.lk/lib/sites/default/files/gva-sliderlayer-upload/library-2.png. No invented news dates or official staff profiles are included; the site links to current official listings. No credential-containing resource materials were carried over.

## Next milestone — admin/CMS
Replace the content registry with a typed repository interface fetching published records from a database. Use the same components and routes; admins should not need to edit source code.

Recommended editable models: global site settings (logo, palette, hero, university links, contact, social links); navigation and ordering; page slugs, titles, sections, SEO and status; page-related links; library hours and holiday exceptions; branch libraries; staff; resource entries/categories; news/events with dates and media; FAQs; downloads; service cards; highlights; homepage sections and visibility; integration URLs.

Recommended implementation: PostgreSQL; an authenticated admin route; role-based privileges (editor/publisher/administrator); draft and published revisions; audit history; media uploads with allowlists and file size caps; link and slug validation; preview before publish; cache revalidation and backups. Koha remains the source of truth for circulation/records/authentication. Do not copy patron credentials into the CMS. Keep admin sign-in distinct from patron login.

The admin dashboard and backend are deliberately deferred to milestone 2, in accordance with the frontend-first scope.
