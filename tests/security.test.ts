import { describe, expect, it, vi } from "vitest";
import { hashedIp, verifyTurnstile } from "../backend/src/security";
import type { Env } from "../backend/src/types";
const env = {
  APP_ORIGIN: "https://cvpilot.example",
  RATE_LIMIT_SECRET: "a".repeat(40),
  TURNSTILE_SECRET_KEY: "test-only",
} as Env;
describe("security boundaries", () => {
  it("hashes IPs deterministically without retaining the address", async () => {
    const first = await hashedIp(env, "192.0.2.1");
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).toBe(await hashedIp(env, "192.0.2.1"));
    expect(first).not.toBe(await hashedIp(env, "192.0.2.2"));
  });
  it("rejects unconfigured or failed challenges", async () => {
    await expect(verifyTurnstile({} as Env, "token")).rejects.toThrow();
    const fetcher = vi.fn(
      async () =>
        new Response(JSON.stringify({ success: false }), { status: 200 }),
    );
    await expect(verifyTurnstile(env, "token", fetcher)).rejects.toThrow(
      "Verification failed",
    );
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it("rejects tokens for other hostnames or actions", async () => {
    for (const result of [
      { success: true, hostname: "other.example", action: "feedback" },
      { success: true, hostname: "cvpilot.example", action: "login" },
      { success: true },
    ]) {
      const fetcher = vi.fn(async () => new Response(JSON.stringify(result)));
      await expect(verifyTurnstile(env, "token", fetcher)).rejects.toThrow(
        "Verification failed",
      );
    }
  });
  it("accepts a verified challenge through the provider boundary", async () => {
    const fetcher = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            success: true,
            hostname: "cvpilot.example",
            action: "feedback",
          }),
          { status: 200 },
        ),
    );
    await expect(
      verifyTurnstile(env, "token", fetcher),
    ).resolves.toBeUndefined();
  });
});
