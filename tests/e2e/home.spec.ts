import { expect, test } from "@playwright/test";

const REMOVED_SECTIONS = [
  "Today's investment intelligence",
  "Discover your next investment opportunity",
  "Everything you need to research better investments.",
  "Your personal investment research workspace.",
  "Transparent research. Structured intelligence.",
];

test.describe("homepage", () => {
  test("renders the live product sections and removes the old landing sections", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Market heatmap",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("3,696", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("500", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("105", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Model portfolios" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Company research" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Stock screener" }),
    ).toBeVisible();

    for (const heading of REMOVED_SECTIONS) {
      await expect(page.getByRole("heading", { name: heading })).toHaveCount(0);
    }
  });

  test("hero and section links point at real product routes", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("link", { name: "Explore portfolios" }).first(),
    ).toHaveAttribute("href", "/portfolio");
    await expect(
      page.getByRole("link", { name: "Open the screener" }).first(),
    ).toHaveAttribute("href", "/screener");

    const portfolioCard = page.locator('main a[href^="/portfolio/"]').first();
    await expect(portfolioCard).toBeVisible();
    await portfolioCard.click();
    await expect(page).toHaveURL(/\/portfolio\//);
  });

  test("homepage watchlist action persists locally", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await page
      .getByRole("button", { name: "Add NVDA to watchlist" })
      .first()
      .click();

    const stored = await page.evaluate(() =>
      window.localStorage.getItem("stockmonk:watchlist:v1"),
    );
    expect(stored).toContain("NVDA");

    await page.reload({ waitUntil: "networkidle" });
    await page.goto("/watchlist", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("link", { name: /NVIDIA/i }).first(),
    ).toBeVisible();
  });

  test("responsive layout has no horizontal overflow", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  });
});
