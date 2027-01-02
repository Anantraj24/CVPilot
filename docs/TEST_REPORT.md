# Test report

Local checks: pnpm quality runs formatting, lint, strict types, Vitest and the production build. The unit and D1 suites cover deterministic scoring, schemas, proposal guards, ownership, revision conflicts, idempotent creation, restore and account deletion.

Playwright checks guest creation, job analysis and persistence, mobile navigation, synthetic PDF/DOCX import, DOCX export, invalid signatures and axe scans at 390px and 1440px. The production preview test checks offline navigation and local creation without caching API responses.

Google OAuth, real Turnstile delivery and WebGPU inference need owner-configured services or compatible hardware and were not verified. Browser scans do not establish full WCAG conformance. No production performance measurements have been collected.

The focused V8 coverage run reported 100% branches for shared/scoring.ts and shared/resume.ts. A 90% branch gate is now part of the quality command. This is code coverage, not proof of scoring validity.

Job revision conflicts, idempotent job creation and account-binding checks are covered by D1 integration tests. Cloud job UI uses a browser test with an isolated API stub.

## January 2027: workspace and linked-job update

- `pnpm quality`: formatting, lint, strict TypeScript, 23 unit/integration tests and production build passed.
- `pnpm test:e2e`: 13 Chromium tests passed, including keyboard quick actions, guide persistence, linked-job offline retry and accessibility smoke checks.
- `pnpm test:preview`: 1 production offline-shell test passed.
- Browser checks used synthetic data and a local Chromium executable. Real Google OAuth, Turnstile, GPU inference, external PDF readers and physical-device testing remain unverified.

## Optional metrics and local diagnostics

- Added isolated D1 migration tests for fixed event validation, authentication, aggregate-only storage and retention pruning.
- `pnpm quality` passed 25 unit/integration tests and the production build.
- `pnpm test:e2e` passed 14 Chromium tests; `pnpm test:preview` passed the production offline-shell test.
- The daily retention cron and migration have not been deployed or verified on a live Cloudflare account.

## Review sync, gallery and export verification

- `pnpm quality`: formatting, lint, strict types, 30 unit/integration tests and production build passed.
- `pnpm test:e2e`: 19 Chromium tests passed, including opted-in review sync, gallery at 390/768/1440, and direct PDF download.
- `pnpm test:preview`: 1 production offline-shell test passed.
- A synthetic downloaded PDF was rendered with Poppler and its text extracted successfully. This is not a substitute for external reader and device testing.
- Review sync was tested against an isolated browser API mock and D1 integration tests, not live OAuth or production services.

## Performance and usage follow-up

- Quality passed 30 unit/integration tests and enforced the initial bundle budget.
- 19 browser tests and 1 production offline-shell test passed.
- D1 tests verify daily counts do not increase on idempotent retries or conflicts.
- Initial static graph: 180,550 bytes JavaScript and 4,940 bytes CSS, gzip, in the local build.

## Import review follow-up

- Explicit date ranges and contact links are extracted without inferring missing dates.
- `pnpm quality`: 32 unit/integration tests and production build passed.
- `pnpm test:e2e`: 19 passed; `pnpm test:preview`: 1 passed.
- Complex layout accuracy and external/device checks remain unverified.

## PDF layout follow-up

- Added conservative horizontal text ordering for clear two-column PDFs.
  Ambiguous, rotated and right-to-left layouts retain the PDF's original order.
- Synthetic geometry tests and a real generated two-column PDF browser test passed.
- `pnpm quality`: 35 unit/integration tests and build budget passed.
- `pnpm test:e2e`: 20 passed. `pnpm test:preview`: 1 passed.

## Document import resource limits

- DOCX ZIP directory metadata is checked for encryption, missing document XML,
  entry count and expanded-size limits before parsing. This does not prove the
  archive contents are safe; parsing remains in a terminable worker.
- PDF imports are limited to 50 pages and extracted text to 500,000 characters.
  A 30-second worker timeout and cancellation prevent indefinite UI waits.
- Synthetic archive-boundary tests and the full quality command passed.

## Turnstile feedback boundary

Public feedback now checks the verified token's hostname against APP_ORIGIN and
its action against the feedback widget action. Tests reject missing and mismatched
claims. Real provider verification still requires configured staging credentials.

## PDF content and pagination verification

- Added browser exports checked independently with Poppler's `pdfinfo` and
  `pdftotext`: a classic synthetic A4 résumé must contain selectable text in
  reading order, and a longer résumé must retain its first and last markers
  across multiple pages.
- Added a sparse student import fixture to verify missing sections remain empty.
- Browser test environments require `poppler-utils` (CI installs it).
- These synthetic checks do not replace visual checks in external PDF readers.
- Local verification: 40 unit/integration tests, 23 browser tests and one
  production offline test passed. The two new PDF content tests passed using
  Poppler; no external reader or live provider was tested.

## Feedback retry

Public feedback now resets the single-use Turnstile widget after each submission
attempt. A browser test with an isolated widget stub verifies a failed request
can be retried with a fresh token. Live provider verification remains pending.

## Release hardening

- Updated PDF.js and Drizzle to patched releases, and refreshed the test
  toolchain. Dependency overrides address advisories in transitive tooling.
  `pnpm audit --audit-level high` reported no known vulnerabilities at review.
- Added cancellation tests for local AI initialization and tests for the
  production deployment configuration guard. No GPU inference or cloud
  deployment was performed.
- The production deploy guard requires an exact HTTPS origin, a real D1
  binding, the production environment and a non-placeholder Turnstile site key.

- Local verification after dependency hardening: 42 unit/integration tests,
  26 browser tests, one production offline test and three release-config tests
  passed. Browser checks include 320–1920px shell layouts and skip-link focus.
- The deployment command was also checked with placeholder configuration: it
  refused to deploy. No remote resources or secrets were created.
- A local production-environment build emitted the production Worker
  configuration and DB binding; its placeholder origin remains intentionally
  blocked. No deployment was attempted.
