# CVPilot

A privacy-first workspace for reviewing a resume against a job description. CVPilot's readiness score is an explainable heuristic, not a proprietary ATS score or a hiring guarantee.

## Local development

Use Node.js 24 and pnpm 11.25.0.

```sh
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
pnpm dev
```

Open the address printed by Vite. Run `pnpm quality` for formatting, lint, types, tests and the production build. See [build status](docs/BUILD_STATUS.md) for what is and is not implemented.

## Layout

| Feature                                | Edit here                   |
| -------------------------------------- | --------------------------- |
| Interface and routes                   | frontend/src                |
| API and authentication                 | backend/src                 |
| Database schema and migrations         | database                    |
| Resume contracts, matching and scoring | shared                      |
| Automated checks                       | tests and .github/workflows |
| Architecture and verification          | docs                        |

The Worker owns API requests. The browser renders the interface and processes original files locally. No production cloud resources are created by the local commands.

## Verification and cloud setup

```sh
pnpm db:migrate:local
pnpm quality
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:preview
```

Guest mode works without credentials. Cloud sign-in requires Google OAuth and Worker secrets; see [deployment preparation](docs/DEPLOYMENT.md). Resume sync is opt-in per document. Jobs and cloud reviews can be explicitly synced from Cloud sync; job edits require another sync. The [build tracker](docs/BUILD_STATUS.md) lists remaining acceptance work.
