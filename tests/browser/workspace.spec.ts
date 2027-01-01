import { test, expect } from "@playwright/test";
test("guest creates a resume, compares a job and persists the review", async ({
  page,
}) => {
  await page.goto("/app/new");
  await page.getByLabel("Resume title").fill("Synthetic developer");
  await page.getByRole("button", { name: "Create resume" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Example Candidate");
  await page.getByLabel("Email", { exact: true }).fill("example@example.test");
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
  await page
    .getByRole("combobox", { name: "Resume", exact: true })
    .selectOption({ label: "Synthetic developer" });
  await page.getByRole("button", { name: "Run analysis" }).click();
  await expect(page.getByText("READINESS SCORE")).toBeVisible();
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(
    page.getByRole("button", { name: "Saved", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText("Saved reviews")).toBeVisible();
});
test("mobile navigation and privacy controls fit the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app");
  await expect(
    page.getByRole("navigation", { name: "Mobile workspace navigation" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Resumes", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Resumes", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Open settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
});

test("imports a synthetic DOCX locally and exports the reviewed document", async ({
  page,
}) => {
  const { Document, Packer, Paragraph } = await import("docx");
  const bytes = await Packer.toBuffer(
    new Document({
      sections: [
        {
          children: [
            new Paragraph("Example Candidate"),
            new Paragraph("example@example.test"),
            new Paragraph("Skills"),
            new Paragraph("React, Python"),
            new Paragraph("Projects"),
            new Paragraph("Synthetic project"),
          ],
        },
      ],
    }),
  );
  const external: string[] = [];
  page.on("request", (request) => {
    if (
      !request.url().startsWith("http://127.0.0.1:5173") &&
      !request.url().startsWith("data:")
    )
      external.push(request.url());
  });
  await page.goto("/app/import");
  await page.locator('input[type="file"]').setInputFiles({
    name: "example.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: bytes,
  });
  await expect(
    page.getByRole("heading", { name: "Review extracted details" }),
  ).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Confirm and open editor" }).click();
  await expect(
    page.getByRole("heading", { name: "example", exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "DOCX" }).click();
  expect((await download).suggestedFilename()).toBe(
    "Example_Candidate_CVPilot.docx",
  );
  expect(external).toEqual([]);
});

test("rejects a mismatched file signature", async ({ page }) => {
  await page.goto("/app/import");
  await page.locator('input[type="file"]').setInputFiles({
    name: "bad.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a PDF"),
  });
  await expect(page.getByRole("alert")).toContainText("contents do not match");
});
