import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const config = JSON.parse(
  readFileSync(new URL("../backend/wrangler.jsonc", import.meta.url), "utf8"),
);
const production = config.env?.production;
const origin = production?.vars?.APP_ORIGIN || "";
const databaseId = production?.d1_databases?.[0]?.database_id || "";
if (
  process.env.CVPILOT_DEPLOY_APPROVED !== "yes" ||
  !origin.startsWith("https://") ||
  origin.includes(".invalid") ||
  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    databaseId,
  ) ||
  databaseId === "00000000-0000-0000-0000-000000000000"
) {
  console.error(
    "Deployment blocked. Configure the production origin and D1 ID, then explicitly set CVPILOT_DEPLOY_APPROVED=yes after owner approval.",
  );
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
