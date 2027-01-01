import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:5173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "pnpm dev --host 127.0.0.1",
    url: "http://127.0.0.1:5173/api/v1/health",
    timeout: 120000,
    reuseExistingServer: false,
    env: {
      XDG_CONFIG_HOME: "/tmp/cvp-config",
      XDG_CACHE_HOME: "/tmp/cvp-cache",
    },
  },
});
