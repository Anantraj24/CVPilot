# Release audit

**Not production-ready yet.** The source is on main; no deployment or remote migration has been authorized or performed.

## Verified locally

- Strict TypeScript, lint, formatting, unit tests and production build.
- D1 integration tests for resource isolation, account binding, revisions, deletion and idempotent writes.
- Browser tests for local import, editing, analysis, DOCX export, mobile navigation and accessibility smoke checks.
- Production Worker preview and offline shell navigation without caching API responses.
- Focused V8 branch coverage for resume schema and scoring meets the 90% gate.

## Remaining gates

- Configure Google OAuth and Turnstile in a separately approved staging environment; verify real sign-in and feedback.
- Verify real WebGPU model download, inference, cancellation and cache clearing on supported hardware.
- Exercise cloud conflict and offline retry flows with real signed-in sessions across browsers.
- Automated Poppler text/pagination checks cover synthetic exports; verify external readers and perform manual screen-reader and mobile Safari review.
- Complete performance measurements on representative devices and audit Cloudflare free-tier quotas.
- Linked job edits and optionally enabled future reviews are queued for the active account. Review uploads require matching source content and revision checks. Real multi-device provider verification remains open.
- The development control gallery, direct PDF export, route splitting and build budgets are implemented. Import review supports moving entries and now extracts explicit date ranges and contact links. Complex multi-column extraction still requires human review.
- Remaining acceptance work includes broader anonymized parser fixtures and independent security review. The dependency audit and local regression suite do not replace that review. Manual/provider gates above are not completed by a green CI run.

Do not infer release readiness from local test coverage alone.

The production configuration guard and owner steps are in MANUAL_RELEASE_STEPS.txt. No secrets or cloud resources have been provisioned.
