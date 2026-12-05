import { expect, test } from "@playwright/test";

test.describe("research library", () => {
  test("renders all 500 reports as an editorial two-column library", async ({
    page,
  }) => {
    await page.goto("/discover", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Deep-dive Research" }),
    ).toBeVisible();
    await expect(page.getByText(/500 research reports/)).toBeVisible();
    await expect(
      page.getByPlaceholder(/Search companies, tickers/i),
    ).toBeVisible();

    const rows = page.locator("#research-library [data-research-row]");
    await expect(rows).toHaveCount(30);
    await expect(rows.first()).toContainText(/min read/);
    await expect(rows.first().locator("img")).toHaveCount(1);

    const firstHref = await rows.first().getAttribute("href");
    expect(firstHref).toMatch(/^\/stocks\//);
  });

  test("searches by ticker or title and opens the report", async ({ page }) => {
    await page.goto("/discover", { waitUntil: "networkidle" });

    const input = page.getByPlaceholder(/Search companies, tickers/i);
    await input.fill("MSFT");
    await page.getByRole("button", { name: "Search research" }).click();

    await expect(page).toHaveURL(/\/discover\?.*q=MSFT/);
    const rows = page.locator("#research-library [data-research-row]");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Microsoft");
    await rows.first().click();
    await expect(page).toHaveURL(/\/stocks\/MSFT/);
  });

  test("sector filtering and sorting compose with pagination", async ({
    page,
  }) => {
    await page.goto("/discover?sector=Technology&sort=name", {
      waitUntil: "networkidle",
    });

    await expect(page.getByLabel("Sector")).toHaveValue("Technology");
    await expect(page.getByLabel("Sort research")).toHaveValue("name");
    const rows = page.locator("#research-library [data-research-row]");
    await expect(rows.first()).toContainText("Technology");

    const nextHref = await page
      .locator('nav[aria-label="Research pagination"] a')
      .filter({ hasText: "Next" })
      .getAttribute("href");
    expect(nextHref).toContain("sort=name");
    expect(nextHref).toContain("sector=Technology");
  });

  test("keeps the directory and screener routes reachable", async ({
    page,
  }) => {
    await page.goto("/discover", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("link", { name: "Company directory" }),
    ).toHaveAttribute("href", "/discover/all-stocks");
    await expect(
      page.getByRole("link", { name: "Screener", exact: true }).first(),
    ).toHaveAttribute("href", "/screener");
  });

  test("is a single column on mobile without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/discover", { waitUntil: "networkidle" });

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);

    const columns = await page
      .locator("#research-library")
      .evaluate((element) => getComputedStyle(element).gridTemplateColumns);
    expect(columns.split(" ")).toHaveLength(1);
  });
});
