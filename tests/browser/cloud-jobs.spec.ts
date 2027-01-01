import { test, expect } from "@playwright/test";
test("edits a local job and explicitly syncs to the selected account", async ({
  page,
}) => {
  const saved: Record<string, unknown>[] = [];
  let ownerHeader: string | undefined;
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    let body: unknown = {};
    if (path.endsWith("/config/public"))
      body = {
        googleEnabled: true,
        turnstileSiteKey: null,
        localAiEnabled: false,
      };
    else if (path.endsWith("/me"))
      body = {
        user: {
          id: "test-owner",
          name: "Example",
          email: "example@example.test",
        },
      };
    else if (path.endsWith("/resumes")) body = [];
    else if (path.endsWith("/jobs") && req.method() === "POST") {
      ownerHeader = req.headers()["x-cvpilot-account"];
      const input = req.postDataJSON() as Record<string, unknown>;
      body = { ...input, id: input.clientId, revision: 1 };
      saved.push(body as Record<string, unknown>);
    } else if (path.endsWith("/jobs")) body = saved;
    await route.fulfill({ json: body });
  });
  await page.goto("/app/jobs/new");
  await page.getByLabel("Title (optional)").fill("Developer");
  await page
    .getByLabel("Job description", { exact: true })
    .fill("React required. Build web applications.");
  await page.getByRole("button", { name: "Review requirements" }).click();
  await page.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("link", { name: "Job library" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(
    page.getByRole("heading", { name: "Edit job description" }),
  ).toBeVisible();
  await page.getByLabel("Title (optional)").fill("Frontend developer");
  await page.getByRole("button", { name: "Review requirements" }).click();
  await page.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("link", { name: "Cloud sync" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Sync job" }).click();
  await expect.poll(() => saved.length).toBe(1);
  expect(ownerHeader).toBe("test-owner");
  expect(saved[0].title).toBe("Frontend developer");
});
