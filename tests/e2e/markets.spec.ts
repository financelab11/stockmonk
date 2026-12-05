import { expect, test } from "@playwright/test";

test.describe("markets", () => {
  test("shows the heatmap, index and sector moves, and today's board", async ({
    page,
  }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width < 1024, "the desktop heatmap and table are desktop-only");

    await page.goto("/markets", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Markets" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Market heatmap" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Markets today" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Today's board" }),
    ).toBeVisible();

    const periods = page.getByRole("group", { name: "Heatmap return period" });
    const oneMonth = periods.getByRole("button", { name: "1M" });
    await oneMonth.click();
    await expect(oneMonth).toHaveAttribute("aria-pressed", "true");

    const tile = page.locator(".heat-tile").first();
    await expect(tile).toBeVisible();
    await tile.hover();
    await expect(
      page.getByText(/Hover or focus a tile for the company/),
    ).toHaveCount(0);
    await expect(page.getByText(/market cap/).first()).toBeVisible();

    const row = page.locator("table tbody tr").first();
    const href = await row.locator("a").first().getAttribute("href");
    expect(href).toMatch(/^\/stocks\//);
    await row.locator("a").first().click();
    await expect(page).toHaveURL(/\/stocks\//);
  });

  test("is responsive and keeps company logos on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/markets", { waitUntil: "networkidle" });

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await expect(
      page.getByRole("heading", { name: "Market heatmap" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Markets today" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Today's board" }),
    ).toBeVisible();
    expect(
      await page.locator("main img").filter({ visible: true }).count(),
    ).toBeGreaterThan(3);
  });
});
