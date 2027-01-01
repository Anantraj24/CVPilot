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

for (const conflict of [false, true]) {
  test(
    conflict
      ? "offers choices for an existing cloud job conflict"
      : "shows job limit without offering conflict choices",
    async ({ page }) => {
      let cloudId = "";
      let lookups = 0;
      await page.route("**/api/v1/**", async (route) => {
        const req = route.request();
        const path = new URL(req.url()).pathname;
        if (path.endsWith("/config/public")) {
          await route.fulfill({
            json: {
              googleEnabled: true,
              turnstileSiteKey: null,
              localAiEnabled: false,
            },
          });
        } else if (path.endsWith("/me")) {
          await route.fulfill({
            json: {
              user: {
                id: "test-owner",
                name: "Example",
                email: "example@example.test",
              },
            },
          });
        } else if (path.endsWith("/jobs") && req.method() === "POST") {
          cloudId = (req.postDataJSON() as { clientId: string }).clientId;
          await route.fulfill({
            status: 409,
            json: {
              error: {
                code: conflict ? "JOB_CONFLICT" : "JOB_LIMIT",
                message: conflict
                  ? "This job differs from the saved cloud version."
                  : "The cloud limit is 30 jobs.",
              },
            },
          });
        } else if (cloudId && path.endsWith("/" + cloudId)) {
          lookups++;
          await route.fulfill({
            json: {
              id: cloudId,
              revision: 2,
              company: "",
              title: "Other role",
              location: "",
              description: "Different cloud description.",
            },
          });
        } else {
          await route.fulfill({ json: [] });
        }
      });
      await page.goto("/app/jobs/new");
      await page.getByLabel("Title (optional)").fill("Developer");
      await page
        .getByLabel("Job description", { exact: true })
        .fill("React required. Build web applications.");
      await page.getByRole("button", { name: "Review requirements" }).click();
      await page.getByRole("button", { name: "Save job" }).click();
      await page.getByRole("link", { name: "Cloud sync" }).click();
      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Sync job" }).click();
      if (conflict) {
        await expect(
          page.getByRole("button", { name: "Keep local" }),
        ).toBeVisible();
        expect(lookups).toBe(1);
      } else {
        await expect(
          page.getByText("The cloud limit is 30 jobs.", { exact: true }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Keep local" }),
        ).toHaveCount(0);
        expect(lookups).toBe(0);
      }
    },
  );
}

test("syncs edits only after a job has been linked", async ({
  page,
  context,
}) => {
  let saved: Record<string, unknown> | undefined;
  let patches = 0;
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    let body: unknown = [];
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
    else if (path.endsWith("/jobs") && req.method() === "POST") {
      const input = req.postDataJSON() as Record<string, unknown>;
      saved = { ...input, id: input.clientId, revision: 1 };
      body = saved;
    } else if (path.endsWith("/jobs")) body = saved ? [saved] : [];
    else if (
      saved &&
      path.endsWith("/" + String(saved.id)) &&
      req.method() === "PATCH"
    ) {
      patches++;
      saved = { ...saved, ...req.postDataJSON(), revision: 2 };
      body = saved;
    }
    await route.fulfill({ json: body });
  });
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/app/jobs/new");
  await page.getByLabel("Title (optional)").fill("Developer");
  await page
    .getByLabel("Job description", { exact: true })
    .fill("React required. Build web applications.");
  await page.getByRole("button", { name: "Review requirements" }).click();
  await page.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("link", { name: "Cloud sync" }).click();
  await page.getByRole("button", { name: "Sync job" }).click();
  await expect(page.getByText("Linked to cloud")).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("link", { name: "Job library" }).first().click();
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Title (optional)").fill("Updated Developer");
  await page.getByRole("button", { name: "Review requirements" }).click();
  await page.getByRole("button", { name: "Save job" }).click();
  expect(patches).toBe(0);
  await context.setOffline(false);
  await expect.poll(() => patches, { timeout: 40000 }).toBe(1);
  expect(saved?.title).toBe("Updated Developer");
});
