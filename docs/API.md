# API

All application routes are under /api/v1. GET /health and /config/public are public. Better Auth is mounted at /api/auth/*. Other routes require a session. Mutations require the configured same-origin Origin header.

- /me: GET profile, DELETE with confirmation
- /me/profile: PATCH validated profile
- /resumes: GET or POST; /resumes/:id: GET, PATCH or DELETE
- /resumes/:id/versions: GET or POST; /resumes/:id/restore/:versionId: POST
- /jobs: GET or POST; /jobs/:id: PATCH or DELETE
- /analyses: GET or POST; /analyses/:id: GET or DELETE
- /usage, /export/account: GET
- /feedback: authenticated POST; /feedback/public: Turnstile-protected POST

Lists accept a bounded offset. Resume writes require a revision; conflicts return 409. Errors contain code, message and requestId, never a stack trace.
