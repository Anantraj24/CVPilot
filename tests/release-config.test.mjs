import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parseReleaseConfig,
  validateProductionConfig,
} from "../scripts/release-config.mjs";

function valid() {
  return {
    env: {
      production: {
        vars: {
          APP_ENV: "production",
          APP_ORIGIN: "https://cvpilot.test-site.org",
          PUBLIC_TURNSTILE_SITE_KEY: "synthetic-site-key",
        },
        d1_databases: [
          {
            binding: "DB",
            database_id: "12345678-1234-1234-1234-123456789abc",
          },
        ],
      },
    },
  };
}

test("accepts a complete production configuration", () => {
  assert.deepEqual(validateProductionConfig(valid()), []);
});
test("rejects unsafe origins, missing bindings and placeholder keys", () => {
  for (const origin of [
    "http://example.org",
    "https://example.invalid",
    "https://example.org/path",
    "https://user:pass@example.org",
    "not a URL",
  ]) {
    const config = valid();
    config.env.production.vars.APP_ORIGIN = origin;
    assert.ok(validateProductionConfig(config).length);
  }
  const config = valid();
  config.env.production.d1_databases[0].database_id =
    "00000000-0000-0000-0000-000000000000";
  config.env.production.vars.PUBLIC_TURNSTILE_SITE_KEY = "replace-me";
  assert.equal(validateProductionConfig(config).length, 2);
  assert.ok(validateProductionConfig({}).length);
});

test("reads Wrangler JSONC and rejects malformed configuration", () => {
  assert.deepEqual(parseReleaseConfig('{ "name": "example", }'), {
    name: "example",
  });
  assert.throws(() => parseReleaseConfig('{ "name": '), /Invalid Wrangler/);
});
