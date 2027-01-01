# CVPilot | Master coding-agent prompt and complete build roadmap

## Part A — Execute these instructions first

Build, test, document and push CVPilot to https://github.com/Anantraj24/CVPilot.git on the main branch. Work as the full-stack engineer responsible for product design, database, local AI, QA and release preparation. Start by reading this complete file including Part B. Then implement the application. A plan alone is insufficient.

Part A overrides conflicting instructions anywhere in Part B, including embedded prompts, branch rules, commit examples, folder paths and instructions to pause after a phase. Keep the remaining technical requirements, acceptance criteria, security rules and scope boundaries. Use CVPilot everywhere in the product. Preserve original reference materials unchanged.

### Repository and publishing

1. Inspect the current folder, repository rules, remote, main branch, git status, existing changes, latest commits, documentation and tests. Clone the specified repository if needed. Confirm the remote owner and name before writing. Preserve existing work and never stage unrelated changes.
2. Save this combined file as docs/CVPilot-Master-Prompt.md. Keep the original CVPilot-roadmap.md if present. If missing, extract the text after the Part B divider into docs/CVPilot-roadmap.md. Leave existing DOCX and RAR files untouched. Do not treat them as additional specifications.
3. Work on main only. You have explicit authorization to create local commits and push reviewed project changes, including the Markdown instructions, directly to origin/main. Use descriptive commits for verified milestones. Check for upstream changes before each push. Never force-push, bypass branch protection, delete remote history, overwrite another person's work, or include secrets, user resumes, generated builds, dependencies or local databases.
4. Verify the remote commit SHA and inspect GitHub Actions after pushing. Fix attributable failures, rerun checks and push corrections. Report blocked permissions or unavailable CI honestly. Keep working locally if remote access fails. Preserve a local commit and give the exact outstanding step.
5. Authorization covers GitHub source pushes only. Do not deploy publicly, enable automatic deployment, create paid resources, publish releases, tag versions, run remote migrations or modify production data without separate approval. Prepare deployment configuration and run local previews. Check for existing auto-deploy triggers before pushing and flag any conflict.

### Required directory layout

Use a single pnpm workspace with clearly named top-level folders. Replace every apps/app path in the roadmap with the corresponding location below. Do not maintain duplicate app structures. The filenames are examples of how to name real implementations. Create each file when needed.

| Location | Responsibility and example filenames |
| --- | --- |
| frontend/src | React entry point main.tsx, App.tsx, routes and pages such as DashboardPage.tsx |
| frontend/src/features | Group related screens and components by feature, e.g. resumes/ResumeEditor.tsx, analysis/ScoreBreakdown.tsx, copilot/SuggestionReview.tsx |
| frontend/src/services | Browser-only work such as parseResumePdf.ts, exportResumeDocx.ts and localAiWorker.ts |
| frontend/src/storage | Local Dexie database, guest persistence and sync state |
| frontend/src/components and frontend/src/styles | Reusable interface components, design tokens and responsive styling |
| backend/src | Hono Worker entry worker.ts and application setup app.ts |
| backend/src/routes | HTTP endpoints such as healthRoutes.ts, resumeRoutes.ts and analysisRoutes.ts |
| backend/src/services and backend/src/middleware | Business operations, session checks, ownership checks, input validation and error handling |
| database | Drizzle schema, D1 connection, repositories, numbered SQL migrations and synthetic seed data |
| shared | Pure scoring engine, resume schema, versioned skill dictionary and typed API contracts used across packages |
| tests | Integration tests, browser workflows, synthetic fixtures and accessibility checks |
| docs | Setup, architecture, decisions, progress, release evidence and runbooks |
| .github/workflows | Continuous integration for clean installs, checks, tests and builds |

Keep package manifests, lockfile, workspace configuration, safe environment examples, README and tool configuration easy to find. Database code must never enter the browser bundle. Keep the single-origin Worker deployment. One root command should start both frontend and backend locally. Document local database setup and migrations.

Use PascalCase for React components, camelCase for functions and descriptive module names, numbered snake_case SQL migrations and matching test filenames. Avoid vague names like stuff, helpers2 or finalNew. Keep functions focused. Remove unused imports, duplicate logic, dead code and needless dependencies. Explain important design choices in plain English for a student learning the codebase. Include a README table showing which file to edit for each feature and trace one complete request from UI to database and back.

### Execution and quality

- Complete the initial specification and all 30 phases in order. Audit existing work before changing it. Resume verified progress and reuse working code. Do not pause between phases for routine approval. For each phase implement, test, inspect the diff, fix regressions, record evidence and continue. If blocked, complete independent work and return to the blocker.
- Use the stack and exact scoring model in Part B. Verify maintained package versions, official provider limits and compatibility. Aim for zero monthly cost within free tiers. Preserve guest workflows and non-AI functionality on unsupported devices or exhausted quotas. Require consent for large downloads and make cancellation work.
- Keep original resumes local. Never fabricate qualifications or metrics. Show evidence, confidence and editable suggestions. Never imply an official employer ATS score or guarantee interviews. Keep real and synthetic data separate.
- Design an original CVPilot logo, favicon and coherent light and dark themes. Use clear typography, restrained colors, meaningful whitespace, visible keyboard focus and purposeful motion. Use desktop width intelligently and adapt the editor and preview for phones. Avoid fake testimonials, decorative clutter, nested cards and generic marketing filler.
- Inspect actual rendered screens at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels. Verify navigation, forms, touch targets, scrolling, error recovery and loading, empty and success states. Fix clipping and overflow.
- No fake production data, simulated AI, hardcoded scores, dead buttons or placeholder integrations. Do not disable checks. Run formatting, lint, strict type checks, unit, integration, accessibility and end-to-end checks as applicable, plus production build and Worker preview. Meet all coverage thresholds in Part B. Verify PDF and DOCX exports visually and by extracting text. Test offline use, cross-user isolation, sync conflicts and network failures with synthetic data. Confirm original files never leave the browser.
- Keep PROJECT_RULES.md, README.md and all roadmap documents current. Use docs/BUILD_STATUS.md as the authoritative tracker for every phase. Record implemented versus verified work, exact commands, results, evidence, affected files, blockers and next action. Maintain docs/DEVELOPMENT_PROGRESS.md, docs/KNOWN_ISSUES.md, docs/TEST_REPORT.md and docs/FINAL_AUDIT.md without conflicting status claims.
- Before a context reset, checkpoint unfinished work and exact next steps. On resume, inspect the current Git diff, status, latest commit, this file and tracker. Continue from the last verified state. Do not start over.
- Finish by auditing each requirement. Fix release blockers and rerun affected checks. Report the repository URL, branch, pushed commit links, CI results, phase status, verified features, limitations, test evidence, setup commands, environment variables, external actions still needed, expected cost limits and release readiness. Distinguish failed, blocked and untested checks. Never invent verification or completion percentages.

Begin now. Read Part B completely and carry out the work under Part A.

## Part B — Original CVPilot-roadmap.md follows verbatim

# ATS Copilot SaaS — Complete MonkeyCode Build Roadmap

> Working product name: **ATS Copilot**. Replace it once before Phase 1 and keep the chosen name unchanged afterward.

## 0. Reality Check

No coding agent can guarantee a completely bug-free application. The practical target is:

- deterministic core logic;
- strict TypeScript;
- small, independently runnable phases;
- tests for every critical rule;
- production-like local previews;
- security and accessibility gates;
- deployment smoke tests;
- no automatic paid usage.

This roadmap is designed to keep the owner cost at **₹0/month while the application remains inside free-tier limits**. When a free quota is exhausted, the application must fail safely, preserve local editing, and never silently create billable usage.

---

# 1. Product Definition

## 1.1 Product Promise

ATS Copilot helps students, job seekers, and working professionals:

1. import a resume;
2. verify that it was parsed correctly;
3. paste a target job description;
4. receive an explainable resume-match analysis;
5. improve individual sections without fabricated claims;
6. export an ATS-safe PDF or DOCX.

Never market the result as an official ATS score. Use the term **Resume Match Score** or **ATS Readiness Score** and explain the scoring methodology.

## 1.2 Primary Personas

### Student

Needs:

- first-resume guidance;
- education and projects weighted appropriately;
- internship matching;
- missing-experience alternatives;
- simple explanations.

### Active Job Seeker

Needs:

- fast job-specific tailoring;
- missing-skill evidence;
- reusable resume variants;
- version comparison;
- export speed.

### Working Professional

Needs:

- achievement-focused rewriting;
- leadership and seniority alignment;
- career-transition analysis;
- privacy;
- concise, credible language.

## 1.3 MVP Scope

The production MVP includes:

- local guest mode;
- Google OAuth cloud account;
- PDF and DOCX import in the browser;
- structured parsing review;
- job-description input;
- deterministic ATS-readiness analysis;
- evidence-based recommendations;
- structured resume editor;
- local AI rewrites through WebLLM where supported;
- non-AI fallback suggestions;
- version history;
- dashboard;
- PDF and DOCX export;
- responsive light/dark UI;
- privacy controls;
- account deletion;
- feedback collection;
- deployment to a free `workers.dev` URL.

## 1.4 Explicit Non-Goals for MVP

Do not build:

- employer candidate ranking;
- resume scraping from job sites;
- paid AI APIs;
- payment processing;
- transactional email;
- collaborative editing;
- teams or universities;
- mobile applications;
- browser extensions;
- original document cloud storage;
- OCR for scanned PDFs;
- microservices;
- Redis;
- WebSockets;
- vector databases;
- unlimited usage promises.

---

# 2. Final Zero-Cost Technology Stack

## 2.1 Full-Stack Deployment

Use one same-origin Cloudflare Worker deployment:

- React 19
- Vite
- TypeScript
- `@cloudflare/vite-plugin`
- Cloudflare Workers Static Assets
- Hono API under `/api/*`
- Cloudflare D1
- Drizzle ORM
- Better Auth
- Google OAuth
- Cloudflare Turnstile on abuse-sensitive endpoints

One origin avoids cross-domain CORS and authentication-cookie issues.

## 2.2 Frontend

- React 19
- React Router
- Tailwind CSS
- Radix UI primitives
- TanStack Query
- Zustand for transient UI state only
- React Hook Form
- Zod
- Framer Motion, used sparingly
- Lucide React
- `react-error-boundary`
- `react-helmet-async` only if needed for SPA metadata

## 2.3 Local Document Processing

- PDF.js for digital PDF extraction
- Mammoth.js for DOCX extraction
- File API and ArrayBuffer
- Web Workers for parsing
- IndexedDB through Dexie
- checksum through Web Crypto API

## 2.4 Local AI

- WebLLM
- WebGPU feature detection
- dedicated Web Worker
- browser Cache Storage or IndexedDB for model caching
- provider-neutral local AI interface
- deterministic fallback when local AI is unavailable

Do not bundle model weights into the application build. Load an allowlisted model only after explicit user action.

## 2.5 Export

- `@react-pdf/renderer` or browser print for PDF
- `docx` package for DOCX
- deterministic templates from structured JSON

## 2.6 Testing and Quality

- Vitest
- React Testing Library
- MSW
- `@cloudflare/vitest-pool-workers`
- Playwright
- ESLint
- Prettier
- TypeScript strict mode
- `axe-core` or `@axe-core/playwright`
- GitHub Actions

## 2.7 Package Management

Use `pnpm` workspaces without Turborepo.

---

# 3. Repository Architecture

```text
ats-copilot/
├── apps/
│   └── app/
│       ├── src/
│       │   ├── client/
│       │   │   ├── app/
│       │   │   ├── components/
│       │   │   ├── features/
│       │   │   ├── hooks/
│       │   │   ├── layouts/
│       │   │   ├── lib/
│       │   │   ├── pages/
│       │   │   ├── routes/
│       │   │   ├── stores/
│       │   │   └── styles/
│       │   ├── worker/
│       │   │   ├── app.ts
│       │   │   ├── auth/
│       │   │   ├── db/
│       │   │   ├── middleware/
│       │   │   ├── modules/
│       │   │   └── services/
│       │   └── shared/
│       ├── migrations/
│       ├── public/
│       ├── tests/
│       ├── vite.config.ts
│       └── wrangler.jsonc
├── packages/
│   ├── ats-engine/
│   ├── resume-schema/
│   ├── skill-dictionary/
│   ├── shared-contracts/
│   └── ui/
├── docs/
│   ├── adr/
│   ├── architecture/
│   ├── product/
│   └── runbooks/
├── .github/workflows/
├── pnpm-workspace.yaml
├── package.json
├── PROJECT_RULES.md
└── README.md
```

## Architectural Boundaries

- `resume-schema` contains platform-independent schemas and types.
- `ats-engine` is pure TypeScript with no React, Worker, database, or AI dependency.
- `skill-dictionary` contains normalized skills and aliases.
- `shared-contracts` contains API DTOs, error codes, and constants.
- `ui` contains reusable visual primitives.
- browser parsing never imports server code.
- Worker routes call services; routes do not contain business logic.
- database access is isolated in repositories.
- AI output never writes directly to a resume; it creates a proposed operation requiring validation and user acceptance.

---

# 4. Product Data Model

Better Auth owns its required user, session, account, and verification tables.

## Application Tables

### `user_profiles`

- `user_id` primary key and foreign key
- `display_name`
- `career_stage`
- `target_role`
- `locale`
- `theme`
- `created_at`
- `updated_at`

### `resumes`

- `id`
- `user_id`
- `title`
- `target_role`
- `current_version_id`
- `created_at`
- `updated_at`
- `deleted_at`

### `resume_versions`

- `id`
- `resume_id`
- `version_number`
- `source`
- `content_json`
- `plain_text`
- `change_summary`
- `checksum`
- `created_at`

Store structured content, not original uploaded files.

### `jobs`

- `id`
- `user_id`
- `company_name`
- `job_title`
- `description_raw`
- `description_json`
- `status`
- `created_at`
- `updated_at`

### `analyses`

- `id`
- `user_id`
- `resume_version_id`
- `job_id`
- `score`
- `scoring_version`
- `result_json`
- `created_at`

### `recommendations`

- `id`
- `analysis_id`
- `category`
- `priority`
- `section_id`
- `problem`
- `reason`
- `evidence_json`
- `suggestion_json`
- `status`
- `created_at`

### `daily_usage`

- `user_id`
- `usage_date`
- `analyses_count`
- `cloud_saves_count`
- `exports_count`
- `updated_at`

### `feedback`

- `id`
- `user_id` nullable
- `category`
- `rating`
- `message`
- `context_json`
- `created_at`

### `audit_events`

- `id`
- `user_id`
- `action`
- `entity_type`
- `entity_id`
- `metadata_json`
- `created_at`

## Required Indexes

- unique `resumes(user_id, id)` ownership access pattern
- unique `resume_versions(resume_id, version_number)`
- `resumes(user_id, updated_at desc)`
- `jobs(user_id, updated_at desc)`
- `analyses(user_id, created_at desc)`
- `analyses(resume_version_id, job_id)`
- `recommendations(analysis_id, priority)`
- unique `daily_usage(user_id, usage_date)`
- `audit_events(user_id, created_at desc)`

## Free-Tier Retention Limits

Implement hard application limits:

- 10 cloud resumes per user;
- 20 versions per resume;
- 30 saved jobs per user;
- 50 analyses retained per user;
- original files never uploaded;
- guest data remains only in IndexedDB;
- deleted cloud data is hard-deleted after a short recoverable period only if recovery is implemented; otherwise delete immediately.

---

# 5. Resume Schema

Use stable IDs for sections and items.

```ts
interface ResumeDocument {
  schemaVersion: string;
  basics: ResumeBasics;
  summary: ResumeSection<string>;
  skills: ResumeSection<SkillGroup[]>;
  experience: ResumeSection<ExperienceItem[]>;
  education: ResumeSection<EducationItem[]>;
  projects: ResumeSection<ProjectItem[]>;
  certifications: ResumeSection<CertificationItem[]>;
  awards: ResumeSection<AwardItem[]>;
  languages: ResumeSection<LanguageItem[]>;
  customSections: ResumeSection<CustomItem[]>[];
  settings: ResumeRenderSettings;
}
```

Every user-editable item needs:

- stable `id`;
- `position`;
- normalized fields;
- source confidence when imported;
- optional source text evidence;
- timestamps only where needed.

Use Zod schemas and migrations between schema versions.

---

# 6. Deterministic ATS Scoring

## 6.1 Score Composition

Use version `ats-readiness-v1`:

- required and preferred skill coverage: 25%
- experience and responsibility alignment: 20%
- weighted keyword coverage: 15%
- achievement quality: 15%
- parsing and formatting safety: 10%
- content completeness: 10%
- readability and concision: 5%

## 6.2 Rules

The score must be:

- deterministic;
- explainable;
- independent of an LLM;
- repeatable for identical input;
- versioned;
- backed by evidence spans;
- unit tested.

## 6.3 Persona Adjustment

Do not alter the 100-point total. Adjust internal evidence weights:

- student: projects, education, coursework, internships;
- job seeker: target-role evidence and required skills;
- professional: achievements, scope, leadership, seniority.

## 6.4 No-Fabrication Rule

A recommendation may not assert a skill, achievement, metric, company, title, date, certification, or responsibility that is absent from confirmed resume data.

When a metric is useful but unknown, create a question or placeholder, never an invented number.

---

# 7. AI Architecture

## 7.1 AI Is Optional

All core product value must work without WebGPU or an AI model.

## 7.2 Interface

```ts
interface ResumeAiProvider {
  isSupported(): Promise<boolean>;
  initialize(options: AiModelOptions): Promise<void>;
  proposeBulletRewrite(input: BulletRewriteInput): Promise<ResumeOperation[]>;
  proposeSummaryRewrite(input: SummaryRewriteInput): Promise<ResumeOperation[]>;
  explainRecommendation(input: ExplanationInput): Promise<AiExplanation>;
  dispose(): Promise<void>;
}
```

## 7.3 AI Operation Format

AI returns validated operations, not an entire rewritten resume:

```ts
interface ResumeOperation {
  operation: "replace" | "insert" | "remove" | "reorder";
  sectionId: string;
  itemId?: string;
  fieldPath: string;
  originalValue?: unknown;
  proposedValue: unknown;
  reason: string;
  evidenceIds: string[];
  requiresFactConfirmation: boolean;
}
```

## 7.4 Runtime Requirements

- load AI code only when the user opens Copilot;
- show compatibility before model download;
- show model size and privacy information;
- require explicit consent before download;
- show download and initialization progress;
- run inference in a Web Worker;
- support cancellation;
- cap input length;
- validate JSON output with Zod;
- retry once only for invalid structure;
- never send resume data to a hosted AI endpoint;
- clear model and generated data on request.

---

# 8. API Design

All API routes use `/api/v1`.

## Public

- `GET /api/v1/health`
- `GET /api/v1/config/public`
- Better Auth routes under `/api/auth/*`
- `POST /api/v1/feedback/public` protected by Turnstile and rate limits

## Authenticated

- `GET /api/v1/me`
- `PATCH /api/v1/me/profile`
- `DELETE /api/v1/me`
- `GET /api/v1/resumes`
- `POST /api/v1/resumes`
- `GET /api/v1/resumes/:resumeId`
- `PATCH /api/v1/resumes/:resumeId`
- `DELETE /api/v1/resumes/:resumeId`
- `GET /api/v1/resumes/:resumeId/versions`
- `POST /api/v1/resumes/:resumeId/versions`
- `POST /api/v1/resumes/:resumeId/restore/:versionId`
- `GET /api/v1/jobs`
- `POST /api/v1/jobs`
- `PATCH /api/v1/jobs/:jobId`
- `DELETE /api/v1/jobs/:jobId`
- `GET /api/v1/analyses`
- `POST /api/v1/analyses`
- `GET /api/v1/analyses/:analysisId`
- `POST /api/v1/feedback`
- `GET /api/v1/usage`
- `GET /api/v1/export/account`

Do not create an endpoint for AI inference.

## Standard Error Shape

```json
{
  "error": {
    "code": "RESUME_NOT_FOUND",
    "message": "The requested resume was not found.",
    "requestId": "...",
    "details": {}
  }
}
```

Never expose stack traces or database errors to clients.

---

# 9. Human-Crafted UI/UX System

## 9.1 Visual Direction

Use an editorial productivity aesthetic, not a generic AI-neon design.

Influences:

- Linear for density and polish;
- Notion for content hierarchy;
- Apple for restraint;
- Grammarly for inline assistance;
- modern recruiting software for data clarity.

Avoid:

- excessive gradients;
- glowing purple AI cards everywhere;
- glass effects on every surface;
- oversized hero text that wastes space;
- random rounded cards without hierarchy;
- animated backgrounds;
- inaccessible low-contrast gray text.

## 9.2 Design Tokens

### Spacing

Use a 4px base grid:

- `1`: 4px
- `2`: 8px
- `3`: 12px
- `4`: 16px
- `5`: 20px
- `6`: 24px
- `8`: 32px
- `10`: 40px
- `12`: 48px

### Radius

- controls: 10px
- cards: 14px
- dialogs: 18px
- pills: full radius

### Typography

Use a privacy-friendly system stack:

```css
font-family: Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont,
  "Segoe UI", sans-serif;
```

Suggested scale:

- display: 48/52, 700
- page title: 32/38, 650
- section title: 22/28, 650
- card title: 16/24, 600
- body: 15/24, 400
- small: 13/20, 400
- label: 12/16, 600

### Color Intent

Use neutral surfaces with one restrained accent:

- accent: indigo or blue;
- success: green;
- warning: amber;
- critical: red;
- info: blue;
- neutral: slate/zinc.

All text and controls must meet WCAG AA contrast.

### Motion

- hover: 120–160ms;
- panels/dialogs: 180–240ms;
- no animation longer than 300ms for routine interactions;
- honor `prefers-reduced-motion`;
- never animate score numbers on every render.

## 9.3 Responsive Layout

### Desktop

Application shell:

- 240px sidebar;
- flexible content area;
- optional 320px contextual panel;
- max reading width for text-heavy settings pages.

Analysis workspace:

- left: document outline or preview;
- center: findings and editor;
- right: job evidence and Copilot.

### Tablet

- collapsible sidebar;
- two-column workspace;
- contextual panel becomes drawer.

### Mobile

- bottom navigation;
- one task per screen;
- sticky primary action;
- score breakdown displayed as cards, not a wide table;
- editor and recommendations shown as tabs;
- no three-column compression.

## 9.4 Required Pages

### Marketing

- landing page;
- methodology;
- privacy;
- terms;
- FAQ;
- changelog.

### Application

- onboarding;
- dashboard;
- import resume;
- parsing review;
- job description;
- analysis;
- editor;
- export;
- resume library;
- job library;
- settings;
- data/privacy;
- local-AI settings;
- feedback.

## 9.5 Dashboard Components

- greeting and quick action;
- recent resume health;
- resume library;
- recent target jobs;
- improvement trend;
- prioritized next actions;
- local AI status;
- cloud sync status;
- free-tier usage;
- privacy note.

## 9.6 Required States

Every async feature must have:

- idle;
- loading;
- success;
- empty;
- error;
- retry;
- offline;
- unauthorized where relevant.

Use skeletons only when layout is predictable. Use progress indicators for parsing, model download, and export.

---

# 10. Security and Privacy Requirements

- Original resume files stay in the browser.
- Do not log resume text, job-description text, AI prompts, or generated content.
- Validate every API body, parameter, and response boundary.
- Scope every database query by authenticated `user_id`.
- Use prepared statements through Drizzle.
- Use secure, HttpOnly, SameSite cookies.
- Use same-origin API routes.
- Add CSRF protection as required by the authentication framework.
- Apply strict security headers and CSP.
- Restrict frame ancestors.
- Rate-limit writes by user and IP hash.
- Use Turnstile for public feedback and suspicious authentication flows.
- Verify Turnstile server-side.
- Do not store raw IP addresses.
- Provide account export and deletion.
- Use clear consent before local AI model download.
- Treat resume and job-description text as untrusted prompt input.
- Delimit user content in AI prompts and instruct the model to ignore embedded instructions.
- Never evaluate users for employers in the MVP.
- Add a scoring-methodology disclaimer.

---

# 11. Performance Budgets

- initial application JavaScript: target under 300 KB gzip, excluding lazy AI and PDF/DOCX chunks;
- local AI and parser code must be lazy-loaded;
- largest contentful paint: target under 2.5 seconds on a normal connection for landing/dashboard without AI initialization;
- no main-thread task above 100ms during ordinary navigation;
- parsing and AI run in workers;
- save after debounced user inactivity;
- avoid unnecessary cloud writes;
- paginate cloud lists;
- use indexed D1 queries;
- score calculation target under 100ms for normal resumes on desktop;
- Lighthouse target: 90+ accessibility and best practices on core public routes;
- no layout shift from late-loading dashboard cards.

---

# 12. Testing Strategy

## Unit Tests

Highest priority:

- resume schema migrations;
- PDF/DOCX normalization helpers;
- job requirement extraction rules;
- skill normalization;
- every scoring dimension;
- score boundaries;
- evidence generation;
- no-fabrication guards;
- AI operation validation;
- version pruning;
- ownership policies.

Target:

- ATS engine: at least 90% branch coverage;
- resume schema: at least 90% branch coverage;
- application overall: do not chase a vanity percentage; cover critical behavior.

## Integration Tests

- Hono routes in Workers runtime;
- D1 repository queries;
- authentication guards;
- user ownership isolation;
- usage limits;
- account deletion;
- cloud save conflicts;
- Turnstile verification adapter with test doubles.

## Component Tests

- import dropzone;
- parsing review;
- score breakdown;
- recommendation card;
- editor forms;
- AI compatibility state;
- export controls;
- destructive confirmations.

## End-to-End Tests

Critical flows:

1. guest imports resume, adds job, receives analysis, edits, exports;
2. authenticated user saves and restores a version;
3. user cannot access another user’s resource;
4. unsupported scanned PDF produces a helpful error;
5. local AI unavailable still allows complete deterministic workflow;
6. account deletion removes user-owned data;
7. mobile navigation completes the core workflow.

## Fixtures

Maintain synthetic resumes for:

- student;
- junior developer;
- senior engineer;
- career changer;
- manager;
- missing dates;
- two-column PDF;
- malformed DOCX;
- scanned PDF detection;
- keyword-stuffed resume;
- prompt injection text;
- non-English text detection.

Never commit real resumes.

---

# 13. Git and MonkeyCode Working Method

MonkeyCode should execute one phase per task and one branch per phase.

## Branch Pattern

```text
phase/00-specification
phase/01-foundation
phase/02-domain
...
```

## For Every Phase

1. Create a new MonkeyCode task.
2. Attach the repository/project.
3. Paste the phase prompt only.
4. Allow it to inspect the current repository.
5. Require a plan before edits.
6. Let it edit files directly.
7. Require lint, typecheck, tests, build, and preview where applicable.
8. Inspect the diff.
9. Run the review prompt.
10. Fix blocking findings.
11. Commit manually.
12. Merge only when all gates pass.
13. Start a fresh task for the next phase.

Do not ask MonkeyCode to build the entire product in one task.

---

# 14. MonkeyCode Permanent Project Rule

Create `PROJECT_RULES.md` at the repository root and also paste the following into MonkeyCode’s project requirement/specification area.

```md
# ATS Copilot Engineering Contract

You are the senior engineer responsible for ATS Copilot, a privacy-first resume analysis and improvement SaaS.

## Non-Negotiable Stack

- React 19, Vite and strict TypeScript
- Tailwind CSS and Radix UI
- React Router, TanStack Query and Zustand
- Zod and React Hook Form
- One Cloudflare Worker deployment with Static Assets
- Hono API under /api/v1
- Cloudflare D1 with Drizzle ORM
- Better Auth with Google OAuth
- PDF.js and Mammoth.js in the browser
- Dexie/IndexedDB for guest and offline data
- WebLLM for optional browser-only AI
- Vitest, React Testing Library and Playwright
- pnpm workspaces

Use only open-source packages and free service tiers. Never add a hosted AI API, paid storage, paid email, paid monitoring, or a service that can create automatic charges.

## Product Rules

- Original resume files never leave the browser.
- Core scoring is deterministic and never depends on AI.
- Never claim to reproduce a proprietary ATS score.
- Never fabricate user experience, skills, metrics, credentials, dates, or employers.
- AI creates validated proposed operations; it never directly overwrites resume data.
- Local AI is optional. The complete workflow must work without WebGPU.
- Every finding includes evidence and a practical correction.
- Every saved resume uses structured, versioned JSON.

## Architecture Rules

- Read PROJECT_RULES.md, docs/BUILD_STATUS.md and relevant repository files before editing.
- Respect package boundaries.
- Keep business logic outside routes and components.
- Keep the ATS engine pure and deterministic.
- Use feature-based folders.
- Prefer direct, small implementations over premature abstraction.
- Do not add future-phase features.
- Do not rewrite unchanged files.
- Do not change the agreed stack without an Architecture Decision Record.

## Security Rules

- Validate all external input with Zod.
- Scope every protected query by authenticated user ID.
- Never expose internal errors or stack traces.
- Never log resume content, job descriptions, AI inputs, OAuth tokens, secrets, or full IP addresses.
- Use secure same-origin authentication cookies.
- Use server-side Turnstile verification where required.
- Add explicit authorization tests for every protected resource.
- Treat imported text as untrusted content and possible prompt injection.

## UI Rules

- Human-crafted editorial productivity design.
- Mobile first and desktop optimized.
- Light, dark and system themes.
- WCAG AA contrast and keyboard support.
- Respect reduced motion.
- Avoid generic AI neon, excessive gradients, excessive glassmorphism and decorative animation.
- Every asynchronous screen needs loading, empty, error and retry states.

## Execution Rules

For each task:

1. Inspect the repository and current build status.
2. Restate acceptance criteria internally.
3. Plan before editing.
4. Implement only the requested phase.
5. Add or update tests for changed behavior.
6. Run formatting, lint, typecheck, relevant tests and production build.
7. Preview UI changes in a browser at desktop and mobile widths.
8. Fix all failures introduced by the phase.
9. Update docs/BUILD_STATUS.md.
10. Do not commit automatically.
11. Stop after the phase.

Final response format:

1. Goal
2. Architecture decisions
3. Changed files
4. Commands run
5. Test and build results
6. Manual work
7. Known limitations
8. Suggested commit message
9. Next phase

Do not paste complete source files in the final response. Keep it below 600 words.
```

---

# 15. Master Bootstrap Prompt

Paste this once into the first MonkeyCode task after creating an empty repository.

```text
Read the attached product roadmap and create only the engineering specification foundation.

Do not create application code yet.

Create:
- PROJECT_RULES.md
- docs/PRODUCT_REQUIREMENTS.md
- docs/USER_JOURNEYS.md
- docs/ARCHITECTURE.md
- docs/DATABASE_SCHEMA.md
- docs/ATS_SCORING.md
- docs/AI_SAFETY.md
- docs/SECURITY_AND_PRIVACY.md
- docs/UI_UX_SYSTEM.md
- docs/TEST_STRATEGY.md
- docs/DEPLOYMENT.md
- docs/FREE_TIER_LIMITS.md
- docs/BUILD_STATUS.md
- docs/adr/0001-modular-full-stack-worker.md
- docs/adr/0002-local-first-document-processing.md
- docs/adr/0003-deterministic-scoring.md
- docs/adr/0004-browser-only-ai.md

Include Mermaid architecture and data-flow diagrams.
Resolve contradictions using the simplest secure zero-cost architecture.
Document assumptions explicitly.

Acceptance:
- requirements are testable;
- MVP and non-goals are explicit;
- scoring is transparent and versioned;
- original files never leave the browser;
- free-tier failure behavior is documented;
- no source code is created.

Run markdown checks if configured, review the generated documents for contradictions, update BUILD_STATUS and stop.
```

Commit:

```bash
git add .
git commit -m "docs: define ATS Copilot product and architecture"
```

---

# 16. Phase-by-Phase MonkeyCode Prompts

## Phase 1 — Full-Stack Foundation

```text
Implement Phase 1: runnable full-stack foundation.

Create a pnpm workspace with:
- apps/app: React 19, Vite, strict TypeScript, Cloudflare Vite plugin, Worker Static Assets and Hono
- packages/resume-schema
- packages/ats-engine
- packages/skill-dictionary
- packages/shared-contracts
- packages/ui

Add:
- root scripts for dev, format, lint, typecheck, test, build and preview;
- ESLint and Prettier;
- environment typing;
- GET /api/v1/health;
- minimal React health screen;
- SPA fallback;
- Vitest setup for browser packages and Workers runtime;
- GitHub Actions quality workflow;
- .gitignore and safe example environment files.

Do not add database, authentication, resume parsing or real product UI.

Acceptance:
- pnpm install succeeds;
- one command runs frontend and Worker locally;
- health API returns versioned JSON;
- format check, lint, typecheck, tests and production build pass;
- production preview runs in the Workers runtime.
```

Commit:

```bash
git add .
git commit -m "chore: establish Cloudflare full-stack foundation"
```

## Phase 2 — Shared Domain and Resume Schema

```text
Implement Phase 2: platform-independent domain contracts.

In packages/resume-schema create:
- versioned Zod resume schemas;
- stable section/item IDs;
- default empty resume;
- parsing-confidence metadata;
- schema migration framework;
- safe serialization/deserialization;
- validation error mapping.

In shared-contracts create:
- API result/error contracts;
- pagination contracts;
- domain IDs and enums;
- public configuration schema.

Add thorough unit tests, including malformed and old-version fixtures.
Do not add UI, parsing, database or AI.

Acceptance:
- domain packages have no React, Worker or database imports;
- strict typecheck passes;
- invalid documents fail predictably;
- migrations are deterministic and tested.
```

Commit:

```bash
git add .
git commit -m "feat(domain): add versioned resume and API contracts"
```

## Phase 3 — UI Design System

```text
Implement Phase 3: human-crafted accessible design system.

Create packages/ui and the application theme foundation with:
- light, dark and system themes;
- semantic color tokens;
- typography, spacing, radius, shadows and motion tokens;
- Button, IconButton, Input, Textarea, Select, Checkbox, RadioGroup, Tabs, Badge, Avatar, Card, Tooltip, Dropdown, Dialog, Drawer, Toast, Progress, Skeleton, EmptyState, ErrorState and ConfirmDialog;
- focus-visible treatment;
- reduced-motion support;
- responsive AppShell primitives;
- a development-only UI gallery route.

Use Radix primitives where valuable. Do not copy a commercial product or use generic neon AI styling.

Add component tests and accessibility checks.
Verify the gallery at 390px, 768px and 1440px.
Do not build product pages yet.
```

Commit:

```bash
git add .
git commit -m "feat(ui): create accessible ATS Copilot design system"
```

## Phase 4 — Marketing Website

```text
Implement Phase 4: polished public marketing experience.

Add routes:
- /
- /methodology
- /privacy
- /terms
- /faq
- /changelog

Landing sections:
- focused hero with Try locally and Sign in actions;
- three-persona explanation;
- how it works;
- explainable score preview;
- privacy-first local processing section;
- feature grid;
- FAQ;
- restrained final CTA;
- professional footer.

Use real product copy, not lorem ipsum. Make no unsupported claims about ATS guarantees, hiring success or AI accuracy.

Add responsive navigation, metadata, social preview placeholders, semantic headings and keyboard support.
Verify desktop and mobile visually.
Do not add authentication or application functionality.
```

Commit:

```bash
git add .
git commit -m "feat(marketing): build responsive public website"
```

## Phase 5 — Local Guest Data Foundation

```text
Implement Phase 5: local-first guest persistence.

Add:
- Dexie database with schema versioning;
- local resumes, versions, jobs, analyses and settings repositories;
- repository interfaces that future cloud repositories can implement;
- guest workspace service;
- storage availability and quota error handling;
- debounced autosave;
- export local data as JSON;
- clear all local data;
- local data migration tests.

Do not add document import or cloud APIs.

Acceptance:
- the application works offline after loading;
- data survives reload;
- repository contracts do not depend on React;
- storage failures produce actionable errors;
- migrations and deletion are tested.
```

Commit:

```bash
git add .
git commit -m "feat(storage): add versioned local guest persistence"
```

## Phase 6 — Application Shell and Onboarding

```text
Implement Phase 6: authenticated-style application shell in guest mode.

Add:
- /app onboarding;
- /app/dashboard placeholder;
- desktop sidebar;
- mobile bottom navigation;
- command/quick action menu;
- theme control;
- guest/local status indicator;
- onboarding persona and goal selection;
- local profile settings;
- route error boundaries;
- page transition restraint;
- navigation tests.

Onboarding must explain that original documents remain on the device.
Do not add file parsing, scoring or cloud authentication.
Verify at mobile and desktop widths.
```

Commit:

```bash
git add .
git commit -m "feat(app-shell): add onboarding and responsive workspace"
```

## Phase 7 — Secure Resume File Import

```text
Implement Phase 7: browser-only PDF and DOCX import foundation.

Add:
- drag-and-drop and file picker;
- allow only PDF and DOCX;
- configurable size limit with clear errors;
- MIME, extension and file-signature checks where practical;
- SHA-256 checksum;
- lazy-loaded PDF.js and Mammoth.js adapters;
- parsing in Web Workers;
- progress and cancellation;
- digital-PDF text extraction;
- DOCX text and basic structure extraction;
- scanned/image-only PDF detection with an unsupported message;
- no upload/network request during parsing;
- synthetic fixtures and tests.

Do not perform full resume normalization yet.
Use CSP-compatible worker configuration.
```

Commit:

```bash
git add .
git commit -m "feat(import): parse PDF and DOCX resumes locally"
```

## Phase 8 — Resume Normalization and Parsing Review

```text
Implement Phase 8: deterministic resume normalization and confirmation.

Add a parser pipeline that maps extracted text into the versioned resume schema using deterministic rules:
- contact details;
- summary;
- skills;
- experience;
- education;
- projects;
- certifications;
- languages;
- date ranges;
- source spans and confidence.

Build a parsing-review screen where the user can:
- correct field values;
- move misclassified items;
- add/remove sections;
- review low-confidence fields;
- compare source text;
- save the confirmed base version.

Never use AI in this phase.
Add fixtures for one-column, two-column, missing-section and malformed documents.
```

Commit:

```bash
git add .
git commit -m "feat(parser): normalize resumes with review workflow"
```

## Phase 9 — Job Description Workspace

```text
Implement Phase 9: job description capture and deterministic requirement extraction.

Add:
- paste-only job input;
- optional company, role and location fields;
- local save;
- plain-text cleanup;
- requirement classification into required, preferred, responsibility, qualification, certification and context;
- skill and seniority extraction;
- editable review screen;
- duplicate-job detection by normalized checksum;
- word/character limits;
- prompt-injection text treated only as content;
- tests with synthetic job descriptions.

Do not scrape URLs or use AI.
```

Commit:

```bash
git add .
git commit -m "feat(jobs): add reviewed job requirement extraction"
```

## Phase 10 — Skill Dictionary and Matching

```text
Implement Phase 10: maintainable deterministic skill normalization.

Create packages/skill-dictionary with:
- curated initial software, business, design, marketing, finance and general professional skills;
- aliases and canonical names;
- category and type metadata;
- exact and normalized matching;
- safe fuzzy matching with strict thresholds;
- evidence spans;
- duplicate prevention;
- dictionary versioning;
- contribution documentation.

Add skill matching between confirmed resume and reviewed job requirements.
Do not use embeddings or AI.
Add precision-focused tests, including ambiguous short aliases such as R and C.
```

Commit:

```bash
git add .
git commit -m "feat(skills): add versioned evidence-based skill matching"
```

## Phase 11 — ATS Scoring Engine

```text
Implement Phase 11: deterministic ats-readiness-v1 engine.

In packages/ats-engine implement:
- skill coverage;
- experience/responsibility alignment;
- weighted keyword coverage;
- achievement quality;
- formatting/parsing safety;
- completeness;
- readability;
- persona-aware evidence weighting;
- overall score aggregation;
- confidence score;
- evidence and recommendation primitives;
- score versioning.

The package must be pure TypeScript and deterministic.
No UI, database or AI imports.

Add extensive boundary, fixture, regression and property-style tests.
Acceptance:
- same input always produces byte-equivalent normalized results;
- all scores stay between 0 and 100;
- every deduction has evidence and remediation;
- ATS engine reaches at least 90% branch coverage.
```

Commit:

```bash
git add .
git commit -m "feat(scoring): implement explainable ATS readiness engine"
```

## Phase 12 — Analysis Experience

```text
Implement Phase 12: complete analysis workflow and responsive results UI.

Add:
- select confirmed resume and reviewed job;
- local analysis execution;
- progress steps;
- overall score with confidence;
- category breakdown;
- critical, high-impact and optional recommendations;
- required/preferred skill matrix;
- matched evidence;
- missing or unsupported requirements;
- formatting risks;
- methodology drawer;
- save analysis locally;
- rerun after edits;
- mobile-friendly layout.

Do not use AI or cloud APIs.
Avoid a decorative gauge as the only representation; always show textual meaning.
Add tests and browser verification.
```

Commit:

```bash
git add .
git commit -m "feat(analysis): build explainable resume match workspace"
```

## Phase 13 — Structured Resume Editor

```text
Implement Phase 13: production-quality structured resume editor.

Add:
- editable basics, summary, skills, experience, education, projects and certifications;
- add, remove and reorder items;
- autosave;
- undo/redo command history;
- dirty-state and save indicators;
- validation and accessible errors;
- keyboard-friendly item controls;
- desktop split preview and mobile editor/preview tabs;
- create version snapshot on explicit save checkpoint;
- before/after field comparison.

Do not add AI or exports yet.
Do not use arbitrary rich HTML; use structured fields.
```

Commit:

```bash
git add .
git commit -m "feat(editor): add structured resume editing and history"
```

## Phase 14 — ATS-Safe Templates and Export

```text
Implement Phase 14: deterministic resume rendering and export.

Add two restrained ATS-safe templates:
- Classic single-column;
- Modern single-column.

Support:
- typography and spacing controls within safe bounds;
- section ordering;
- live page preview;
- page-count warning;
- PDF export;
- DOCX export;
- sanitized filenames;
- export metadata;
- deterministic snapshot tests where practical.

Avoid tables for core resume layout, text rendered as images, icons in contact details and unsupported font dependencies.
Run all export work in the browser.
```

Commit:

```bash
git add .
git commit -m "feat(export): add ATS-safe PDF and DOCX templates"
```

## Phase 15 — Local AI Runtime

```text
Implement Phase 15: optional browser-only AI runtime foundation.

Add:
- ResumeAiProvider interface;
- WebLLM adapter isolated behind the interface;
- WebGPU support detection;
- approved-model configuration with a small default model selected from the currently supported WebLLM model list and permissive license;
- explicit consent before model download;
- model size, privacy and hardware explanation;
- lazy loading;
- dedicated AI Web Worker;
- download/init progress;
- cancellation and disposal;
- caching;
- structured JSON output validation;
- deterministic fake provider for tests;
- clear unsupported and low-memory fallback states.

Do not add rewriting features yet.
Do not bundle model weights or call hosted inference APIs.
```

Commit:

```bash
git add .
git commit -m "feat(local-ai): add optional WebLLM runtime"
```

## Phase 16 — AI Improvement Copilot

```text
Implement Phase 16: evidence-grounded resume improvement Copilot.

Add:
- bullet rewrite suggestions;
- summary rewrite suggestions;
- concise/impactful/role-aligned modes;
- guided metric questions;
- evidence references;
- ResumeOperation output only;
- Zod validation;
- factuality guard comparing proposed claims with confirmed resume facts;
- accept, edit, reject and undo;
- before/after diff;
- one controlled retry for invalid model JSON;
- deterministic template suggestions when AI is unavailable;
- prompt-injection resistance tests.

Never invent metrics, employers, dates, skills, credentials or responsibilities.
AI may suggest placeholders or questions for missing facts.
Do not silently apply changes.
```

Commit:

```bash
git add .
git commit -m "feat(copilot): add grounded local resume improvements"
```

## Phase 17 — Cloudflare D1 Backend

```text
Implement Phase 17: secure cloud persistence API without authentication integration yet.

Add:
- D1 configuration;
- Drizzle schema and migrations for application tables;
- repository layer;
- Hono service/controller modules;
- standard errors and request IDs;
- environment validation;
- health/readiness endpoints;
- local D1 development workflow;
- indexes and query pagination;
- repository and route integration tests.

Use a temporary test-auth middleware only in tests. Do not expose unprotected production CRUD routes.
Do not upload original resume files.
```

Commit:

```bash
git add .
git commit -m "feat(api): add D1 persistence and service foundation"
```

## Phase 18 — Google Authentication

```text
Implement Phase 18: production authentication using Better Auth and Google OAuth.

Add:
- Better Auth configured for D1;
- Google OAuth only;
- same-origin secure session cookies;
- sign-in, callback, sign-out and session UI;
- authenticated API middleware;
- user profile initialization;
- guest mode preserved;
- sign-in explanation before cloud synchronization;
- protected route handling;
- auth error states;
- tests with provider boundaries mocked;
- manual Google Cloud setup documentation.

Do not add email/password, verification emails or password reset.
Never expose OAuth secrets in client code.
```

Commit:

```bash
git add .
git commit -m "feat(auth): add free Google OAuth authentication"
```

## Phase 19 — Cloud Sync and Conflict Handling

```text
Implement Phase 19: safe local-to-cloud synchronization.

Add authenticated APIs and repositories for:
- resumes;
- resume versions;
- jobs;
- analyses;
- settings;
- usage.

Add:
- explicit guest-to-account import preview;
- per-entity ownership checks;
- optimistic concurrency using updatedAt or revision;
- conflict UI with keep local, keep cloud and duplicate choices;
- offline queue for safe idempotent saves;
- retry with bounded exponential backoff;
- version pruning limits;
- cloud/local sync status;
- multi-user isolation tests.

Never merge text silently during conflicts.
```

Commit:

```bash
git add .
git commit -m "feat(sync): add secure cloud synchronization and conflicts"
```

## Phase 20 — Complete Dashboard

```text
Implement Phase 20: polished production dashboard.

Add:
- onboarding-aware greeting;
- resume health card;
- recent resumes;
- recent target jobs;
- improvement trend based on stored analyses;
- prioritized next actions;
- quick analyze/import/create actions;
- local AI readiness card;
- sync and offline status;
- free usage limits;
- empty, loading, error and retry states;
- responsive desktop and mobile layouts.

Use meaningful data, restrained visualization and accessible charts.
Do not add billing or fake upgrade buttons.
```

Commit:

```bash
git add .
git commit -m "feat(dashboard): complete user workspace and insights"
```

## Phase 21 — Usage Limits and Free-Tier Protection

```text
Implement Phase 21: hard free-tier and abuse controls.

Add:
- application limits for cloud resumes, versions, jobs and retained analyses;
- transactional or conflict-safe daily usage counters;
- per-user and coarse IP-hash rate limiting without storing raw IPs;
- Turnstile adapter and server validation for public feedback and suspicious write flows;
- test keys for automated tests;
- graceful D1 quota and Worker quota error mapping;
- local editing remains available when cloud saving fails;
- no automatic paid-service fallback;
- usage UI and cleanup actions.

Add abuse and limit boundary tests.
```

Commit:

```bash
git add .
git commit -m "feat(limits): enforce zero-cost usage and abuse controls"
```

## Phase 22 — Privacy, Data Export and Deletion

```text
Implement Phase 22: complete privacy controls.

Add:
- privacy dashboard;
- exact explanation of local versus cloud data;
- export account data as JSON;
- delete individual resumes/jobs/analyses;
- clear local browser data;
- clear local AI cache;
- delete cloud account and all owned application data;
- session revocation;
- confirmation requiring an explicit phrase for account deletion;
- audit-safe events without content;
- updated privacy and terms pages;
- deletion and ownership integration tests.

Original files must remain absent from server storage.
```

Commit:

```bash
git add .
git commit -m "feat(privacy): add data control export and deletion"
```

## Phase 23 — Feedback and Product Analytics Without Paid Tools

```text
Implement Phase 23: privacy-respecting product feedback and essential metrics.

Add:
- in-product feedback form;
- optional recommendation helpful/not-helpful controls;
- local event aggregation;
- minimal server events for activation and feature success without resume content, job text or persistent fingerprinting;
- internal protected diagnostics page available only in local development;
- retention limits for events;
- Turnstile on public feedback;
- opt-out setting;
- documented event dictionary.

Do not add Google Analytics, paid analytics, session replay or invasive tracking.
```

Commit:

```bash
git add .
git commit -m "feat(feedback): add privacy-safe product learning signals"
```

## Phase 24 — Security Hardening

```text
Implement Phase 24: focused security hardening.

Audit and fix:
- authentication/session configuration;
- object-level authorization;
- CSRF;
- CSP and security headers;
- untrusted file parsing boundaries;
- file type/size validation;
- prompt injection;
- XSS and unsafe HTML;
- mass assignment;
- rate limits;
- Turnstile server verification;
- sensitive logging;
- data deletion completeness;
- error leakage;
- dependency vulnerabilities;
- D1 query efficiency;
- client-side secrets;
- open redirects;
- tabnabbing;
- export formula or XML injection risks.

Add regression tests for each corrected blocking issue.
Do not perform cosmetic refactors.
```

Commit:

```bash
git add .
git commit -m "security: harden ATS Copilot boundaries and privacy"
```

## Phase 25 — Accessibility and UX Audit

```text
Implement Phase 25: WCAG-focused accessibility and usability audit.

Check and fix:
- keyboard navigation;
- focus order and restoration;
- dialog/drawer traps;
- labels and descriptions;
- heading hierarchy;
- status announcements;
- color contrast;
- non-color meaning;
- reduced motion;
- touch targets;
- mobile zoom;
- error identification;
- progress accessibility;
- chart alternatives;
- editor reordering without drag-only interaction;
- AI download consent clarity.

Run automated axe checks and manually test the critical keyboard flow.
Do not redesign working screens unless an accessibility problem requires it.
```

Commit:

```bash
git add .
git commit -m "a11y: improve keyboard screen-reader and mobile usability"
```

## Phase 26 — Performance and Reliability

```text
Implement Phase 26: measurable performance and reliability improvements.

Profile before changing code.
Improve:
- route-level code splitting;
- lazy parser and export bundles;
- AI bundle isolation;
- Web Worker boundaries;
- query caching;
- unnecessary renders;
- large editor lists;
- IndexedDB write frequency;
- D1 query indexes and projections;
- retry/idempotency behavior;
- offline transitions;
- storage quota handling;
- model cache cleanup;
- production error boundaries.

Add bundle-size reporting and performance budgets.
Record before/after evidence in docs/PERFORMANCE.md.
Avoid speculative micro-optimization.
```

Commit:

```bash
git add .
git commit -m "perf: optimize parsing editor bundles and cloud usage"
```

## Phase 27 — Complete Automated Test Suite

```text
Implement Phase 27: release-grade automated test coverage.

Complete:
- ATS engine unit and regression suite;
- resume schema migration tests;
- parser fixture suite;
- D1 repository integration tests;
- authorization matrix;
- auth boundary tests;
- cloud conflict tests;
- Turnstile tests with official test keys;
- component tests for critical screens;
- Playwright guest workflow;
- Playwright authenticated workflow using a deterministic test-auth strategy that cannot ship enabled in production;
- mobile viewport workflow;
- accessibility smoke suite;
- production build smoke test.

Make tests deterministic. Do not call Google OAuth, hosted AI or external model downloads in CI.
All quality commands must pass from the repository root.
```

Commit:

```bash
git add .
git commit -m "test: complete critical unit integration and end-to-end coverage"
```

## Phase 28 — Documentation and Operational Runbooks

```text
Implement Phase 28: make all documentation match the final code.

Create or update:
- README.md;
- docs/LOCAL_DEVELOPMENT.md;
- docs/FOLDER_STRUCTURE.md;
- docs/API.md;
- docs/DATABASE_SCHEMA.md;
- docs/ATS_SCORING.md;
- docs/AI_MODEL_AND_PRIVACY.md;
- docs/SECURITY_AND_PRIVACY.md;
- docs/TESTING.md;
- docs/DEPLOYMENT.md;
- docs/FREE_TIER_LIMITS.md;
- docs/TROUBLESHOOTING.md;
- docs/INCIDENT_RUNBOOK.md;
- docs/DATA_DELETION_RUNBOOK.md;
- docs/RELEASE_CHECKLIST.md;
- docs/KNOWN_LIMITATIONS.md;
- Mermaid architecture, resume-analysis and cloud-sync sequence diagrams.

Use placeholders, never real secrets.
Verify every documented command against the repository.
```

Commit:

```bash
git add .
git commit -m "docs: complete ATS Copilot engineering documentation"
```

## Phase 29 — Cloudflare Deployment Configuration

```text
Implement Phase 29: production Cloudflare deployment configuration.

Add and verify:
- current compatibility date;
- Worker name placeholder;
- Static Assets SPA handling;
- D1 bindings for local, preview and production;
- migration commands;
- environment variable validation;
- Wrangler deploy scripts;
- production security headers;
- same-origin authentication URL handling;
- local and production OAuth callback documentation;
- GitHub Actions deployment workflow that requires repository secrets;
- preview and production build commands;
- post-deploy smoke script that does not require secrets in source control.

Never create real cloud resources or insert credentials automatically.
Run local production build and Workers-runtime preview.
```

Commit:

```bash
git add .
git commit -m "chore: configure zero-cost Cloudflare deployment"
```

## Phase 30 — Release Audit

```text
Implement Phase 30: final release audit and release-blocking fixes only.

Verify:
- complete guest workflow;
- complete signed-in workflow;
- no original file network upload;
- deterministic scores;
- AI-disabled fallback;
- local AI consent and cancellation;
- PDF and DOCX exports;
- multi-user authorization;
- account deletion;
- responsive mobile UX;
- accessibility;
- CSP and security headers;
- no secrets in repository/history/current build;
- all tests, lint, typecheck and production builds;
- documentation accuracy;
- free-tier limits and safe failure behavior.

Create docs/FINAL_AUDIT.md with pass/fail evidence.
Fix only release blockers and document remaining limitations.
Do not add features.
```

Commit and tag:

```bash
git add .
git commit -m "release: prepare ATS Copilot public beta"
git tag v0.1.0
```

---

# 17. Review Prompts

## Diff Review Prompt

Run after every phase:

```text
Review only the latest git diff against PROJECT_RULES.md and the current phase acceptance criteria.

Do not edit code.

Check:
- correctness;
- architecture boundaries;
- security and authorization;
- privacy and sensitive logging;
- deterministic behavior;
- data consistency;
- Cloudflare Worker compatibility;
- D1 query efficiency;
- error handling;
- accessibility;
- mobile behavior;
- tests;
- unnecessary complexity;
- accidental future-scope work.

Return only:
1. blockers;
2. important issues;
3. optional improvements;
4. exact files and reasons.

Maximum 500 words.
```

## Fix Review Prompt

```text
Fix only the blocker and important issues from the immediately preceding diff review.

Preserve the architecture and phase scope.
Add regression tests for behavioral fixes.
Run the relevant quality gates and update BUILD_STATUS.
Do not implement optional improvements or future features.
Stop when all blocking and important findings are resolved.
```

## Failure Recovery Prompt

```text
Read PROJECT_RULES.md, BUILD_STATUS, the current phase prompt, the latest diff and the failing command output.

Do not restart or regenerate the phase.

1. Identify the first root cause, not downstream symptoms.
2. Make the smallest correct fix.
3. Add a regression test when applicable.
4. Rerun the originally failing command.
5. Run related checks.
6. Update BUILD_STATUS.
7. Stop.

Do not rewrite working files or add features.
```

## UI Critique Prompt

```text
Inspect the running application at 390px, 768px and 1440px.

Do not edit initially.
Review the current phase UI as a senior product designer.

Check:
- visual hierarchy;
- alignment and spacing;
- typography;
- density;
- responsive behavior;
- touch targets;
- empty/loading/error states;
- copy clarity;
- accessibility;
- generic AI-generated visual patterns;
- consistency with PROJECT_RULES.md.

Return no more than 10 prioritized findings with exact routes/components.
Do not request decorative changes without a usability reason.
```

---

# 18. Manual Cloudflare Deployment Runbook

Perform this only after Phase 29 passes locally.

## 18.1 Create Accounts

Create free accounts for:

- GitHub;
- Cloudflare;
- Google Cloud Console.

Use the free `workers.dev` URL. Do not buy a domain during beta.

## 18.2 Install and Authenticate Wrangler

```bash
pnpm install
pnpm exec wrangler login
```

Expected result: browser authorization completes and Wrangler can display the active account.

## 18.3 Create Production D1 Database

```bash
pnpm exec wrangler d1 create ats-copilot-production
```

Copy the generated database ID into the production D1 binding in `wrangler.jsonc`. This ID is not a secret, but keep configuration consistent.

Create a separate preview database:

```bash
pnpm exec wrangler d1 create ats-copilot-preview
```

## 18.4 Run Migrations

Local:

```bash
pnpm db:migrate:local
```

Preview/production only after inspecting generated SQL:

```bash
pnpm db:migrate:preview
pnpm db:migrate:production
```

Expected result: Better Auth and application tables exist with required indexes.

## 18.5 Google OAuth Setup

In Google Cloud Console:

1. Create or select a project.
2. Configure OAuth consent screen.
3. Select external users for public beta.
4. Add application name, support email and privacy/terms URLs.
5. Create an OAuth 2.0 Web Application credential.
6. Add local origin used by the project.
7. Add production `https://<worker-name>.<subdomain>.workers.dev` origin.
8. Add the exact Better Auth Google callback URLs documented by the project.
9. Copy client ID and client secret locally; never paste them into source control or chat.

## 18.6 Add Worker Secrets

Use commands documented by the completed project, typically:

```bash
pnpm exec wrangler secret put BETTER_AUTH_SECRET
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put TURNSTILE_SECRET_KEY
```

Use a cryptographically random Better Auth secret.

Public Turnstile site key may be a non-secret environment variable.

## 18.7 Create Turnstile Widget

In Cloudflare Dashboard:

1. Open Turnstile.
2. Add a widget.
3. Use managed mode.
4. Add the `workers.dev` hostname.
5. Store the site key in public configuration.
6. Store the secret using `wrangler secret put`.
7. Use official test keys in automated tests only.

## 18.8 Deploy

```bash
pnpm quality
pnpm build
pnpm deploy
```

Expected result: Wrangler returns the public `workers.dev` URL.

## 18.9 Production Smoke Test

Test in an incognito browser:

1. Landing page loads.
2. Privacy and methodology pages load directly by URL.
3. Guest workflow completes without sign-in.
4. Network tab confirms the original PDF/DOCX is not uploaded.
5. Google sign-in completes.
6. Guest-to-cloud import asks for confirmation.
7. Cloud resume survives logout/login.
8. Analysis produces identical results for identical input.
9. Local AI unsupported state is usable.
10. On a WebGPU device, local AI requires consent and loads only after action.
11. AI suggestion cannot be applied without acceptance.
12. PDF export opens correctly.
13. DOCX export opens correctly.
14. Another account cannot access the first account’s IDs.
15. Account export works.
16. Account deletion removes cloud records.
17. Mobile layout completes the workflow.
18. Security headers are present.
19. No source maps or logs expose sensitive content.
20. D1 and Worker dashboards show expected low usage.

---

# 19. Environment Variables and Bindings

Exact names may be adjusted during implementation, but maintain this intent.

## Non-Secret

- `APP_ENV`
- `APP_NAME`
- `APP_ORIGIN`
- `PUBLIC_TURNSTILE_SITE_KEY`
- `PUBLIC_LOCAL_AI_ENABLED`
- `PUBLIC_DEFAULT_AI_MODEL_ID`
- D1 binding: `DB`

## Secret

- `BETTER_AUTH_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `TURNSTILE_SECRET_KEY`

Never use `.env` values in committed files. Keep `.dev.vars.example` with placeholders only.

---

# 20. Definition of Done for Every Phase

A phase is complete only when:

- requested scope is implemented;
- no future-scope feature was added;
- formatting passes;
- lint passes;
- strict typecheck passes;
- relevant unit tests pass;
- Worker integration tests pass when backend changed;
- production build passes;
- production runtime preview passes;
- desktop and mobile UI were inspected when UI changed;
- no new console errors or warnings remain;
- no real secret or personal resume exists in the repository;
- docs/BUILD_STATUS.md is current;
- diff review has no blockers or important issues;
- manual commit is created.

---

# 21. Launch Checklist

## Product

- Clear “not an official ATS score” explanation.
- Methodology is understandable.
- Every deduction has evidence.
- Every recommendation has an action.
- Unsupported documents fail clearly.
- AI fallback works.
- User can finish without an account.

## Security

- Object-level authorization tests pass.
- OAuth secrets are server-only.
- CSP works with PDF workers, AI workers and Turnstile.
- Original files are not uploaded.
- Resume text is not logged.
- Account deletion is verified.
- Public feedback is rate-limited and Turnstile-protected.

## Quality

- Root quality command passes.
- E2E suite passes.
- Mobile flow passes.
- Exports open in common readers.
- Score regression fixtures are approved.
- Local AI is tested on supported and unsupported hardware paths.

## Operations

- Free-tier limits documented.
- Quota exhaustion message is tested.
- Local editing remains operational during API failure.
- D1 migrations are reproducible.
- Rollback instructions exist.
- Known limitations are public.

---

# 22. Post-MVP Roadmap

Only begin after real users complete the MVP workflow.

## Release 0.2

- additional ATS-safe templates;
- cover-letter drafting using local AI;
- interview-question preparation;
- stronger student guidance;
- improved skill dictionary;
- optional browser OCR through Tesseract.js after performance evaluation;
- multilingual parsing experiments.

## Release 0.3

- local application tracker;
- reminders through browser notifications;
- role-specific resume variants;
- job comparison;
- guided career-change analysis;
- portfolio project recommendations.

## Release 0.4

- university/career-coach organization model;
- client/student sharing;
- comments;
- reusable templates;
- aggregate usage reporting without employer ranking.

## Paid Infrastructure Trigger

Do not add paid services until at least one is true:

- consistent active users exceed free-tier capacity;
- local AI excludes too many target users;
- users explicitly agree to pay for faster hosted AI;
- cloud storage is a validated requirement;
- operational reliability requires paid capacity.

At that point, paid services must be opt-in, budget-capped, observable and protected from uncontrolled usage.

---

# 23. Final Advice for MonkeyCode

- The specification is the stable artifact; keep it current.
- One phase per task.
- One objective per phase.
- Never accept a large unexplained diff.
- Never merge red tests.
- Never let the agent “temporarily” bypass authorization or validation.
- Do not use `any` to silence TypeScript.
- Do not disable tests to make CI pass.
- Do not replace deterministic scoring with AI judgments.
- Do not upload resumes for convenience.
- Do not add a library when a small standard-platform solution exists.
- Keep the public beta small, transparent and privacy-first.
