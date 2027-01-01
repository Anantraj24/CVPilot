import { test, expect } from "@playwright/test";

test("queues opted-in reviews only for matching linked sources", async ({
  page,
}) => {
  let resume: Record<string, unknown> | undefined;
  let job: Record<string, unknown> | undefined;
  const reviews: Record<string, unknown>[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let body: unknown = [];
    if (path.endsWith("/config/public"))
      body = {
        googleEnabled: true,
        turnstileSiteKey: null,
        localAiEnabled: false,
      };
    else if (path.endsWith("/me"))
      body = {
        user: { id: "owner", name: "Example", email: "example@example.test" },
      };
    else if (path.endsWith("/resumes") && request.method() === "POST") {
      const data = request.postDataJSON() as Record<string, unknown>;
      resume = { ...data, id: data.clientId, revision: 1 };
      body = resume;
    } else if (path.endsWith("/jobs") && request.method() === "POST") {
      const data = request.postDataJSON() as Record<string, unknown>;
      job = { ...data, id: data.clientId, revision: 1 };
      body = job;
    } else if (path.endsWith("/resumes")) body = resume ? [resume] : [];
    else if (path.endsWith("/jobs")) body = job ? [job] : [];
    else if (resume && path.endsWith("/" + String(resume.id))) body = resume;
    else if (job && path.endsWith("/" + String(job.id))) body = job;
    else if (path.endsWith("/analyses") && request.method() === "POST") {
      reviews.push(request.postDataJSON() as Record<string, unknown>);
      body = { id: "review" };
    }
    await route.fulfill({ json: body });
  });
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/app/new");
  await page.getByLabel("Resume title").fill("Example resume");
  await page.getByRole("button", { name: "Create resume" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Example Candidate");
  await page.getByLabel("Skills (comma separated)").fill("React, Python");
  await page.getByRole("button", { name: "Save version" }).click();
  await expect(page.getByText("Version saved")).toBeVisible();
  await page.goto("/app/jobs/new");
  await page.getByLabel("Title (optional)").fill("Developer");
  await page
    .getByLabel("Job description", { exact: true })
    .fill("React required. Python required. Build web applications.");
  await page.getByRole("button", { name: "Review requirements" }).click();
  await page.getByRole("button", { name: "Save job" }).click();
  await page.getByRole("link", { name: "Cloud sync" }).click();
  await page.getByRole("button", { name: "Enable sync" }).click();
  await expect.poll(() => !!resume).toBe(true);
  await page.getByRole("button", { name: "Sync job" }).click();
  await expect.poll(() => !!job).toBe(true);
  const autoSync = page.getByRole("checkbox", {
    name: "Automatically sync future saved reviews for this account",
  });
  await autoSync.click();
  await expect(autoSync).toBeChecked();
  await page.getByRole("link", { name: "Match analysis" }).first().click();
  await page
    .getByRole("combobox", { name: "Resume", exact: true })
    .selectOption({ label: "Example resume" });
  await page
    .getByRole("combobox", { name: "Job description" })
    .selectOption({ label: "Developer" });
  await page.getByRole("button", { name: "Run analysis" }).click();
  await page.getByRole("button", { name: "Save review" }).click();
  await expect.poll(() => reviews.length).toBe(1);
  expect(reviews[0]).toMatchObject({
    resumeId: resume?.id,
    jobId: job?.id,
    expectedResumeRevision: 1,
    expectedJobRevision: 1,
    stage: "student",
  });
});
