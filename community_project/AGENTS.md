# SUSL Library project instructions
- Preserve the original maroon / gold / white design and responsive layouts.
- Edit public website content via content/site.ts until the approved CMS replaces it.
- Never replace Koha or store patron passwords. Keep public search integration separate in lib/integrations.ts.
- Do not fabricate live catalogue records, availability, official dates, staff identities, or service eligibility.
- Verify production URLs (HTTPS), source content, permissions, and privacy before deployment.
- Run npm run typecheck, npm test and npm run build after changes.
- Next milestone: CMS/admin controls with secure authentication, roles, validation, preview/publishing, and audit history; no direct writes to Koha.
