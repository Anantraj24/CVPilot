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

test("rejects a malformed DOCX archive before parsing", async ({ page }) => {
  await page.goto("/app/import");
  await page.locator('input[type="file"]').setInputFiles({
    name: "invalid.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: Buffer.from("PK invalid archive"),
  });
  await expect(page.getByRole("alert")).toContainText(
    "DOCX archive is invalid",
  );
});

test("extracts text from a synthetic digital PDF without uploading it", async ({
  page,
}) => {
  const stream =
    "BT /F1 12 Tf 50 750 Td (Example Candidate) Tj 0 -20 Td (Skills) Tj 0 -20 Td (React Python) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " +
      Buffer.byteLength(stream) +
      " >>\nstream\n" +
      stream +
      "\nendstream",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += i + 1 + " 0 obj\n" + objects[i] + "\nendobj\n";
  }
  const xref = Buffer.byteLength(pdf);
  pdf += "xref\n0 6\n0000000000 65535 f \n";
  for (const offset of offsets.slice(1))
    pdf += String(offset).padStart(10, "0") + " 00000 n \n";
  pdf += "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
  const uploads: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") uploads.push(r.url());
  });
  await page.goto("/app/import");
  await page.locator('input[type="file"]').setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf),
  });
  await expect(
    page.getByRole("heading", { name: "Review extracted details" }),
  ).toBeVisible({ timeout: 30000 });
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(
    "Example Candidate",
  );
  expect(uploads).toEqual([]);
});

test("getting started follows local work and remembers visibility", async ({
  page,
}) => {
  await page.goto("/app");
  await expect(page.getByText("0 of 3 steps complete")).toBeVisible();
  await page.getByRole("button", { name: "Hide guide" }).click();
  await expect(page.getByRole("button", { name: "Show guide" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Show guide" }).click();
  await expect(page.getByText("Add a resume")).toBeVisible();
});

test("quick actions support keyboard search and navigation", async ({
  page,
}) => {
  await page.goto("/app");
  await expect(
    page.getByRole("button", { name: "Quick actions" }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Quick actions" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Search actions").fill("job");
  await dialog.getByRole("link", { name: "Add job description" }).click();
  await expect(
    page.getByRole("heading", { name: "Add a job description" }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("local diagnostics and opt-in metrics settings", async ({ page }) => {
  await page.goto("/app/settings");
  const consent = page.getByRole("checkbox", {
    name: "Share anonymous feature counts when signed in",
  });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await page
    .getByRole("link", { name: "Local development diagnostics" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Local diagnostics" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Control gallery" }),
  ).toBeVisible();
});

test("downloads a text PDF from the resume editor", async ({
  page,
}, testInfo) => {
  await page.goto("/app/new");
  await page.getByLabel("Resume title").fill("PDF test");
  await page.getByRole("button", { name: "Create resume" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Example Candidate");
  await page.getByLabel("Skills (comma separated)").fill("React, Python");
  const download = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "Download PDF" }).click();
  const file = await download;
  await file.saveAs(testInfo.outputPath("resume.pdf"));
  expect(file.suggestedFilename()).toBe("Example_Candidate_CVPilot.pdf");
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile((await file.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(bytes.length).toBeGreaterThan(1000);
});

test("reviews a two-column synthetic PDF in reading order", async ({
  page,
}) => {
  const stream = [
    ["Example Candidate", 40, 780],
    ["Skills", 40, 740],
    ["Projects", 330, 740],
    ["React", 40, 720],
    ["Demo", 330, 720],
    ["Python", 40, 700],
    ["Built APIs", 330, 700],
  ]
    .map(([text, x, y]) => `BT /F1 12 Tf 1 0 0 1 ${x} ${y} Tm (${text}) Tj ET`)
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += "xref\n0 6\n0000000000 65535 f \n";
  offsets.slice(1).forEach((offset) => {
    pdf += String(offset).padStart(10, "0") + " 00000 n \n";
  });
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  await page.goto("/app/import");
  await page.locator('input[type="file"]').setInputFiles({
    name: "columns.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf),
  });
  await expect(
    page.getByRole("heading", { name: "Review extracted details" }),
  ).toBeVisible({ timeout: 30000 });
  const source = page.locator("pre.source-text");
  const text = await source.textContent();
  expect(text!.indexOf("Python")).toBeLessThan(text!.indexOf("Projects"));
});
