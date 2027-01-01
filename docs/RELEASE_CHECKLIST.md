# Release checklist

- Run pnpm quality and browser tests.
- Verify production Worker preview, offline shell, PDF/DOCX export and local import.
- Verify Google OAuth and account deletion in a separate staging environment.
- Test WebGPU inference on supported hardware and fallback on unsupported hardware.
- Inspect CSP, ownership isolation, retention limits and quota behavior.
- Confirm D1 backups and rollback procedure before remote migrations.
- Obtain explicit owner approval before deploying or creating resources.
