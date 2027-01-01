import { test, expect } from "@playwright/test";

for (const width of [390, 768, 1440]) {
  test(`development gallery controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/app/dev/diagnostics");
    await expect(
      page.getByRole("heading", { name: "Control gallery" }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Details" }).click();
    await expect(page.getByText("Details panel")).toBeVisible();
    await page.getByRole("button", { name: "Open dialog" }).click();
    await expect(
      page.getByRole("dialog", { name: "Example dialog" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Open drawer" }).click();
    await expect(
      page.getByRole("dialog", { name: "Example drawer" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close", exact: true }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}
