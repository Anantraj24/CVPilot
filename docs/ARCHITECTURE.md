# Architecture

One Cloudflare Worker serves static assets and Hono API routes. D1 holds structured cloud data; original documents stay in the browser. Shared domain code has no framework or database dependency.

```mermaid
flowchart LR
  File[Local PDF or DOCX] --> Browser[Browser parser]
  Browser --> Review[Structured review]
  Review --> Engine[Deterministic scoring]
  Review --> Local[IndexedDB]
  Local -->|Explicit sync| API[Worker API]
  API --> D1[Cloudflare D1]
```

Cloud writes require a session and ownership checks. Optional AI runs only in the browser and returns proposed edits, never direct changes.
