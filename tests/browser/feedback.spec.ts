import { expect, test } from "@playwright/test";

test("public feedback obtains a fresh challenge after a failed submission", async ({
  page,
}) => {
  let attempts = 0;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/config/public")) {
      await route.fulfill({
        json: {
          googleEnabled: false,
          turnstileSiteKey: "test",
          localAiEnabled: false,
        },
      });
    } else if (path.endsWith("/feedback/public")) {
      attempts++;
      const token = route.request().postDataJSON().token;
      expect(token).toBe("token-" + attempts);
      await route.fulfill(
        attempts === 1
          ? { status: 503, json: { error: { message: "Please retry." } } }
          : { status: 201, json: { ok: true } },
      );
    } else {
      await route.fulfill({ status: 401, json: {} });
    }
  });
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `
      let generation = 0, callback;
      window.turnstile = {
        render: (_, options) => { callback = options.callback; callback("token-" + (++generation)); return "widget"; },
        reset: () => callback("token-" + (++generation)),
        remove: () => {}
      };`,
      }),
  );
  await page.goto("/feedback");
  await page
    .getByLabel("Message", { exact: true })
    .fill("Synthetic feedback for testing.");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByRole("status")).toHaveText("Please retry.");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Feedback received. Thank you.",
  );
  expect(attempts).toBe(2);
});
