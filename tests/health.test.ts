import { describe, expect, it } from "vitest";
import app from "../backend/src/worker";
describe("health", () => {
  it("returns a versioned service response", async () => {
    const response = await app.request("/api/v1/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      version: 1,
      service: "cvpilot",
    });
  });
});
