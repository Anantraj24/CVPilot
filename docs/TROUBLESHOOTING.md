# Troubleshooting

- Missing cloud features: check APP_ORIGIN and the Google/Better Auth secrets in the Worker environment.
- D1 errors: run the local migration and verify the binding name is DB.
- OAuth callback mismatch: register the exact origin followed by /api/auth/callback/google.
- Offline import: parser chunks must have been loaded and cached online first. Browser storage may be evicted.
- Local AI unavailable: check WebGPU and shader-f16 support; use manual editing instead.
- Browser test launch failure: install Playwright Chromium or set CHROMIUM_PATH.
