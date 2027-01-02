# Milestone 4 implementation report

Milestone 4 extends the existing SUSL Library site and admin dashboard. The local PostgreSQL migration adds revisioned site records and a private enquiry inbox. The existing About CMS, resource directory, academic hierarchy, past-paper repository and sign-in remain in their existing modules. The dashboard follows the website’s section order and retains the faculty-to-paper workflow.

## Public pages and imported records

| Area | Pages |
| --- | --- |
| Library Services | Library Membership, Borrowing & Regulations, Fines & Lost Items, Document Supply Service, Digital Document Delivery, Useful Forms, Other Services |
| Research Support | Research Support, Turnitin, Publication Support, Workshops and Webinars, Library Orientation, Consultations |
| News & Projects | Library News, Human Library Project, Community Outreach, Quality Assurance, Library Activities |
| Help & Contact | Contact Us, Frequently Asked Questions, Feedback |

| Record | Count | Content |
| --- | ---: | --- |
| Pages | 21 | Published informational pages and editable section blocks |
| Forms | 8 | Staff membership, book and periodical requisitions, ScienceDirect article requisition, English and Sinhala lost-book forms, no-claims report and interlibrary loans |
| Research guides | 3 | Literature searches, citations and similarity checking, and publication identifiers |
| Workshops | 3 | Two Oxford platform webinars and the ResBaz digital-research session, all dated in 2023 |
| Articles | 8 | Five Human Library accounts, the Let’s Read demonstration, ResBaz and Quality Assurance Cell approval |
| FAQs | 5 | Catalogue, library account, opening hours, membership and contact |
| Website settings | 1 | Initial homepage, header, footer, branding, contact details and metadata |

The [curated import file](../content/site-migration.ts) lists each record, its content and its source URLs. The initial import added 49 records. A second run preserved all 49 and created none. All 14 requested public source pages were retrieved. The import processes 12 source review entries, and each migrated record retains its source URLs. Local evidence is available in `.local/site-sources/manifest.json` after running the collector.

## Administration

- **Library Services** contains service pages and a downloadable forms list. Each form has an editable title, category, display order, linked or uploaded document, and revision history.
- **Research Support** contains support pages, guides and dated events. Registration is available through the dedicated field up to the configured deadline, evaluated using the Sri Lanka calendar. Past events remain in the archive.
- **News & Projects** contains landing pages and articles. Articles support a slug, summary, rich text, featured image, gallery, category, byline, date, attachments, homepage featuring and search metadata. Article slugs remain fixed after creation to preserve links.
- **Help & Contact** contains contact and feedback pages plus ordered, categorised FAQs. The contact page reads the branch records from About. The admin-only **Enquiry Inbox** supports status filters, private notes and auditable status changes. The public forms use server validation, same-origin submission, a hidden spam field and database-backed rate limits.
- **Website Settings** controls homepage banners, content and order, quick access, announcements, navigation, footer links, contact, social links, the logo, metadata and approved HTTPS integration destinations. The existing About editor controls opening hours and branch details.
- The reusable editor supports headings, formatted text, images, galleries, tables, lists, cards, notices, links, downloadable documents, accordions and call-to-action buttons. It includes draft preview, positioning, block visibility, revision history, publishing and unpublishing. Rich text uses a limited formatting vocabulary rendered as escaped text and validated links. Images and PDFs use the established media library. Editors can save drafts, publishers can publish, and administrators manage website settings and enquiries.

## Sources still requiring review

- Published fines, compensation figures and vendor charges lack effective dates. The values are retained in hidden editable blocks. Current borrowing limits, the scope of reading-room restrictions and binding charges require policy confirmation. Koha handles patron-specific balances. [Membership](https://www.sab.ac.lk/lib/library-membership) · [Regulations](https://www.sab.ac.lk/lib/rules-regulations) · [Fines and lost items](https://www.sab.ac.lk/lib/fines-and-lost-items) · [Other services](https://www.sab.ac.lk/lib/other-services)
- All eight official form downloads responded in the direct check. The imported records point to their official DOC or PDF downloads. The importer bundles no copies. An authorized librarian can replace a link with a licensed PDF in the media library. [Useful forms](https://www.sab.ac.lk/lib/useful-forms)
- The consultations and orientation URLs returned a title and the standard contact footer with no usable schedule or booking instructions. The official training archive labels some 2023 dates as upcoming. The imported archives omit old registrations and meeting details. Current service terms and future dates require confirmation. [Consultations](https://www.sab.ac.lk/lib/consultations) · [Orientation](https://www.sab.ac.lk/lib/orientation) · [Workshops](https://www.sab.ac.lk/lib/libraining) · [Official library homepage](https://www.sab.ac.lk/lib/node/1)
- The Quality Assurance Cell displays the dated 2023 plan, its responsibilities and committee roles. The roster is retained for review pending confirmation of current appointments. The historical handbook and institutional review manual links did not respond and remain hidden. [Library Quality Assurance Cell](https://www.sab.ac.lk/lib/lqac)
- Historical articles use the documented activity date where the original posting date was unavailable. No new images were copied during migration. Confirm the reuse permission for any images and documents before uploading copies. [Human Library Project](https://www.sab.ac.lk/lib/hlp) · [Community Outreach](https://www.sab.ac.lk/lib/comout) · [Library Activities](https://www.sab.ac.lk/lib/activities)

## Local setup and verification

```sh
npm run db:migrate
npm run site:collect
npm run site:import
npm run typecheck
npm test
npm run build
```

The default import creates drafts. The local verification database used `npm run site:import -- --publish` for reviewed migration records. The flag publishes newly inserted records only. Re-running the importer preserves existing revisions and source-review decisions. Run the browser suite with a `TEST_BASE_URL` that matches the server’s `APP_ORIGIN`.

### Verified results

- The additive migration applied to the workspace-local database. A separate fresh-schema bootstrap test verified initial account creation, hidden password entry, confirmation and duplicate-account refusal.
- Type checking, the unit and repository test command, and the production build passed. The invitation suite passed all six cases with a local mock transport.
- The 14 existing browser tests passed, including About, authentication, uploads, the resource directory, subject imports, past-paper upload and search, and Koha and E-Repository form destinations.
- The six Milestone 4 browser tests passed, covering editor and publisher permissions, revisions, PDF upload and publication, article and guide pages, FAQ and workshop management, private inbox, homepage changes, navigation, and the dashboard block editor.
- All 21 Milestone 4 landing pages returned HTTP 200 with visible headings and no horizontal overflow at 390 px and at desktop width.
- A live read-only Koha search over the configured HTTP endpoint returned HTTP 200. The HTTPS Koha probe and the configured E-Repository destination timed out. The application continued to submit to the configured legacy endpoints.

No production deployment was performed.
