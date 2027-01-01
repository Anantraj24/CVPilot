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

Guest mode works without credentials. Cloud sign-in requires Google OAuth and Worker secrets; see [deployment preparation](docs/DEPLOYMENT.md). Resume sync is opt-in per document. Select jobs in Cloud sync to enable future edit synchronization for that account. Cloud reviews can be saved manually or queued by opting in for future reviews. The [build tracker](docs/BUILD_STATUS.md) lists remaining acceptance work.

## Follow a request

For example, selecting **Sync job** in
`frontend/src/components/CloudJobs.tsx` checks the current account and calls
`api` in `frontend/src/services/cloudApi.ts`. The browser sends
`POST /api/v1/jobs` with the local job's stable client ID and account binding.
The authenticated route in `backend/src/app.ts` validates the input and calls
`createJob` in `backend/src/services/workspaceService.ts`. That service writes
the owner's job to D1 and returns its revision. The component stores the revision
and snapshot in IndexedDB via `frontend/src/storage/workspace.ts` and refreshes
the cloud list. After the first explicit sync, edits to that linked job are queued locally and retried when the same account is signed in. Unlinking stops future sync; it does not delete the cloud copy.

## Local development tools

On a loopback development server, open `/app/dev/diagnostics` for the control gallery and local metrics. The route is not registered in production.

The editor can download an A4 PDF with selectable text or use browser Print / PDF. Direct export uses built-in Latin fonts; use printing for other scripts. Cloud review auto-sync is opt-in per account and waits for matching linked sources.
