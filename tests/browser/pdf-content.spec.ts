import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";

async function downloadResume(
  page: import("@playwright/test").Page,
  path: string,
) {
  const download = page.waitForEvent("download", { timeout: 60000 });
  await page.getByRole("button", { name: "Download PDF" }).click();
  await (await download).saveAs(path);
}

async function createResume(page: import("@playwright/test").Page) {
  await page.goto("/app/new");
  await page.getByLabel("Resume title").fill("Synthetic export");
  await page.getByRole("button", { name: "Create resume" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Example Candidate");
  await page.getByLabel("Email", { exact: true }).fill("example@example.test");
  await page.getByLabel("Skills (comma separated)").fill("React, Python");
}

function pdfText(path: string) {
  return execFileSync("pdftotext", ["-layout", path, "-"], {
    encoding: "utf8",
  }).replace(/\s+/g, " ");
}

test("classic PDF contains selectable text in reading order on A4", async ({
  page,
}, info) => {
  await createResume(page);
  await page
    .getByLabel("Summary", { exact: true })
    .fill("Builds accessible web applications.");
  const experience = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Experience", exact: true }),
  });
  await experience.getByRole("button", { name: "Add entry" }).click();
  await experience.getByLabel("Title", { exact: true }).fill("Software Intern");
  await experience.getByLabel("Organization / detail").fill("Example Studio");
  await experience
    .getByLabel("Bullets (one per line)")
    .fill("Built a synthetic API");
  const path = info.outputPath("classic.pdf");
  await downloadResume(page, path);
  const details = execFileSync("pdfinfo", [path], { encoding: "utf8" });
  expect(details).toMatch(/Pages:\s+1\b/);
  expect(details).toMatch(
    /Page size:\s+595(?:\.\d+)? x 841(?:\.\d+)? pts \(A4\)/,
  );
  const text = pdfText(path);
  const markers = [
    "Example Candidate",
    "example@example.test",
    "Summary",
    "Builds accessible",
    "Skills",
    "React, Python",
    "Experience",
    "Software Intern",
    "Built a synthetic API",
  ];
  let position = -1;
  for (const marker of markers) {
    const next = text.indexOf(marker, position + 1);
    expect(next, marker).toBeGreaterThan(position);
    position = next;
  }
});

test("long PDF retains beginning and end across pages", async ({
  page,
}, info) => {
  await createResume(page);
  await page.getByLabel("Summary", { exact: true }).fill("FIRSTMARKER");
  const projects = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Projects", exact: true }),
  });
  for (let i = 0; i < 12; i++) {
    await projects.getByRole("button", { name: "Add entry" }).click();
    await projects
      .getByLabel("Title", { exact: true })
      .nth(i)
      .fill("Synthetic project " + i);
    await projects
      .getByLabel("Bullets (one per line)")
      .nth(i)
      .fill(
        "Built and tested a synthetic feature. ".repeat(8) +
          (i === 11 ? "LASTMARKER" : ""),
      );
  }
  const path = info.outputPath("long.pdf");
  await downloadResume(page, path);
  const details = execFileSync("pdfinfo", [path], { encoding: "utf8" });
  const pages = Number(details.match(/Pages:\s+(\d+)/)?.[1]);
  expect(pages).toBeGreaterThan(1);
  const text = pdfText(path);
  expect(text.indexOf("FIRSTMARKER")).toBeGreaterThanOrEqual(0);
  expect(text.indexOf("LASTMARKER")).toBeGreaterThan(
    text.indexOf("FIRSTMARKER"),
  );
});
