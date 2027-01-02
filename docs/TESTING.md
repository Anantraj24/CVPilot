# Testing

```sh
pnpm quality
pnpm exec playwright install chromium
pnpm test:e2e
```

Unit tests cover domain rules and proposal guards. API tests use a disposable Miniflare D1 database and a test-only injected identity. This identity resolver is never used by the production entry point. Browser tests cover guest workflows, local file parsing, export, responsive navigation and axe checks.

For an installed Chromium executable set CHROMIUM_PATH. Real Google OAuth and GPU inference require separate manual verification. Do not use real resumes in fixtures.

## PDF content checks

Browser tests use Poppler's `pdfinfo` and `pdftotext`. On Ubuntu install
`poppler-utils`; on macOS install Poppler via Homebrew. Ensure both commands
are on PATH before running `pnpm test:e2e`. The tests use synthetic data only.
