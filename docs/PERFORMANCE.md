# Performance and reliability

Routes are loaded on demand. The service worker precaches route chunks for
offline navigation, but does not precache on-demand AI, PDF or DOCX exports,
or API responses. This trades a larger background shell cache for reliable
offline navigation after the first successful installation.

## Local build evidence

The prior Vite production build reported a 214.84 kB gzip entry bundle.
After route splitting, Vite reported 180.87 kB for the entry. The automated
budget measures the initial static import graph with Node gzip and reports
180,550 bytes of JavaScript and 4,940 bytes of CSS. These are build-time
measurements, not device or field metrics.

Run `pnpm quality` to enforce the 250 KiB initial JavaScript and 50 KiB CSS
budgets. The lazy AI runtime remains large and is loaded only with consent.
The PDF exporter is also loaded on demand. Representative device, network,
LCP and INP measurements still require a deployed staging environment and
real-device testing.
