# Deployment preparation

No cloud deployment is performed automatically. After owner approval, create separate D1 databases for preview and production, configure their IDs in backend/wrangler.jsonc, and set Worker secrets with Wrangler. Configure Google OAuth callback at the deployed origin under /api/auth/callback/google. Apply reviewed migrations only to the intended database. See the master prompt for the full runbook.
