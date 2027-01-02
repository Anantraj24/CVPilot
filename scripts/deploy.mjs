import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import {
  parseReleaseConfig,
  validateProductionConfig,
} from "./release-config.mjs";
const config = parseReleaseConfig(
  readFileSync(new URL("../backend/wrangler.jsonc", import.meta.url), "utf8"),
);
const errors = validateProductionConfig(config);
if (process.env.CVPILOT_DEPLOY_APPROVED !== "yes" || errors.length) {
  console.error(
    "Deployment blocked. Explicit owner approval and valid production configuration are required.",
  );
  for (const error of errors) console.error(error);
  process.exit(1);
}
const executable = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
for (const args of [
  ["build"],
  [
    "exec",
    "wrangler",
    "deploy",
    "--config",
    "dist/client/cvpilot/wrangler.json",
  ],
]) {
  const result = spawnSync(executable, args, {
    stdio: "inherit",
    env: { ...process.env, CLOUDFLARE_ENV: "production" },
    shell: process.platform === "win32",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
