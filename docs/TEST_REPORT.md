# Test report

Local checks: pnpm quality runs formatting, lint, strict types, Vitest and the production build. The unit and D1 suites cover deterministic scoring, schemas, proposal guards, ownership, revision conflicts, idempotent creation, restore and account deletion.

Playwright checks guest creation, job analysis and persistence, mobile navigation, synthetic PDF/DOCX import, DOCX export, invalid signatures and axe scans at 390px and 1440px. The production preview test checks offline navigation and local creation without caching API responses.

Google OAuth, real Turnstile delivery and WebGPU inference need owner-configured services or compatible hardware and were not verified. Browser scans do not establish full WCAG conformance. No production performance measurements have been collected.
