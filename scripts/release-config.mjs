import { parse } from "jsonc-parser";

export function parseReleaseConfig(source) {
  const errors = [];
  const config = parse(source, errors, { allowTrailingComma: true });
  if (errors.length || !config || typeof config !== "object") {
    throw new Error("Invalid Wrangler configuration.");
  }
  return config;
}

export function validateProductionConfig(config) {
  const production = config?.env?.production;
  const vars = production?.vars;
  const binding = production?.d1_databases?.find(
    (entry) => entry.binding === "DB",
  );
  const errors = [];
  let origin;
  try {
    origin = new URL(vars?.APP_ORIGIN);
  } catch {
    // Report the same actionable error for missing and malformed origins.
  }
  if (
    !origin ||
    origin.protocol !== "https:" ||
    origin.origin !== vars.APP_ORIGIN ||
    origin.username ||
    origin.password ||
    origin.hostname === "localhost" ||
    origin.hostname.endsWith(".invalid") ||
    origin.hostname.endsWith(".example")
  ) {
    errors.push(
      "APP_ORIGIN must be an exact, public HTTPS origin without a path.",
    );
  }
  if (vars?.APP_ENV !== "production")
    errors.push("APP_ENV must be production.");
  if (
    !binding ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      binding.database_id || "",
    ) ||
    binding.database_id === "00000000-0000-0000-0000-000000000000"
  ) {
    errors.push("The production DB binding needs a real D1 database ID.");
  }
  const siteKey = vars?.PUBLIC_TURNSTILE_SITE_KEY;
  if (
    typeof siteKey !== "string" ||
    siteKey.length < 10 ||
    /replace|placeholder|your-/i.test(siteKey)
  ) {
    errors.push("Set the production PUBLIC_TURNSTILE_SITE_KEY.");
  }
  return errors;
}
