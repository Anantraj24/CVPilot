import { test, expect } from "@playwright/test";
test("production shell works offline without caching API responses", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/app/new");
  await expect(
    page.getByRole("heading", { name: "Create a resume" }),
  ).toBeVisible();
  await page.getByLabel("Resume title").fill("Offline draft");
  await page.getByRole("button", { name: "Create resume" }).click();
  await expect(
    page.getByRole("heading", { name: "Offline draft" }),
  ).toBeVisible();
  const keys = await page.evaluate(async () => {
    const names = await caches.keys();
    const entries = await Promise.all(
      names
        .filter((n) => n.startsWith("cvpilot-shell-"))
        .map(async (n) => (await caches.open(n)).keys()),
    );
    return entries.flat().map((r) => new URL(r.url).pathname);
  });
  expect(keys.some((path) => path.startsWith("/api/"))).toBe(false);
});
