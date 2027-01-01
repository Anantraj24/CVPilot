# Local development

Install Node 24 and pnpm 11.25.0. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm db:migrate:local
pnpm dev
```

Open the URL Vite prints. Guest editing works without credentials. For Google OAuth locally, copy backend/.dev.vars.example to backend/.dev.vars, replace every example value and configure the Google callback for the exact APP_ORIGIN. Do not commit secrets. Use the same hostname as APP_ORIGIN.
