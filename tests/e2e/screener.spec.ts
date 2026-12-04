import { expect, test } from "@playwright/test";

test.describe("screener density", () => {
  test("renders 30 rows per page", async ({ page }) => {
    await page.goto("/screener", { waitUntil: "networkidle" });
    await expect(page.locator("tbody tr")).toHaveCount(30);
    await expect(
      page.getByText(/Page 1 of \d+ · showing 30 of/i),
    ).toBeVisible();
  });

  test("keeps the company column compact on mobile", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(
      width >= 1024,
      "mobile screening rows only apply below the desktop breakpoint",
    );

    await page.goto("/screener", { waitUntil: "networkidle" });
    const row = page.locator("[data-mobile-screener-row]").first();
    await expect(row).toBeVisible();
    const box = await row.boundingBox();
    expect(box?.width ?? 999).toBeLessThanOrEqual(390);
  });

  test("model architecture is collapsed until expanded", async ({ page }) => {
    await page.goto("/screener", { waitUntil: "networkidle" });
    const details = page.locator("#methodology details");
    await expect(details).not.toHaveAttribute("open", "");
    await page.locator("#methodology summary").click();
    await expect(details).toHaveAttribute("open", "");
    await expect(
      page.getByText(/winsorized at the 2nd and 98th percentile/i),
    ).toBeVisible();
  });
});
