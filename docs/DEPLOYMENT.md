# Deployment preparation

Deployment is not automatic. Do not create resources, run remote migrations or deploy without owner approval.

1. Create separate free-tier D1 databases for preview and production only after approval.
2. Replace the placeholder IDs and HTTPS origins in the corresponding environments in backend/wrangler.jsonc. Set the exact OAuth callback to the origin plus /api/auth/callback/google.
3. Configure Google OAuth and Turnstile for the intended hostname. Set BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, TURNSTILE_SECRET_KEY and RATE_LIMIT_SECRET using Wrangler secrets for the intended environment. Set the public Turnstile site key in that environment's vars.
4. Review the SQL migration and back up the target database. Apply it explicitly with Wrangler's D1 migration command for the intended environment. Never use a production database for tests.
5. Run pnpm quality, pnpm test:e2e and pnpm test:preview locally. Verify OAuth, account isolation, deletion and local AI on staging.
6. Only after approval, set CVPILOT_DEPLOY_APPROVED=yes and run pnpm run deploy. The script refuses placeholder production configuration and builds the production Worker before deploying.

The repository does not provision cloud resources. Free-tier availability and limits depend on the provider's current terms; check the dashboard before enabling any service. No paid fallback is configured.
