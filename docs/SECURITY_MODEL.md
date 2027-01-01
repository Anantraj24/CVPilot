# Security model

Original files are processed in browser workers. Local data lives in IndexedDB and is accessible to the browser profile. Cloud sync requires explicit opt-in and a verified session. The Worker scopes every protected resource to the session user. Revision checks prevent silent overwrites, and client-generated IDs make resume creation retryable.

Production must use HTTPS, an exact APP_ORIGIN, a random Better Auth secret, Google OAuth credentials and server-side Turnstile verification for public feedback. Write limits use D1 counters; public IPs are HMAC hashed rather than stored raw. Do not log document content or credentials. Review static CSP and Worker configuration before deployment.

Cloud deletion cascades through owned data. Back up only with appropriate consent; local copies are not deleted by cloud account deletion.
