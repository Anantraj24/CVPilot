# Folder guide

- frontend/src/pages: route screens.
- frontend/src/components: shared interface elements.
- frontend/src/services: browser parsing, exports, local AI and sync.
- frontend/src/storage: IndexedDB and workspace state.
- backend/src: Hono routes, authentication and services.
- database: Drizzle schema and numbered D1 migrations.
- shared: platform-independent schemas and scoring.
- tests: unit, D1 integration and browser checks.

To trace a cloud save, start in CloudPage, follow syncManager and cloudApi to backend/src/app.ts, then workspaceService and database/schema.ts.
