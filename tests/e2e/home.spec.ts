import { expect, test } from "@playwright/test";

const REMOVED_SECTIONS = [
  "Today's investment intelligence",
  "Discover your next investment opportunity",
  "Everything you need to research better investments.",
  "Your personal investment research workspace.",
  "Transparent research. Structured intelligence.",
];

test.describe("homepage", () => {
  test("renders the redesigned research-led homepage", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Research beyond the headlines.",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("3,696", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("500", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("105", { exact: true }).first()).toBeVisible();

    for (const heading of [
      "Latest research",
      "Company research",
      "Model portfolios",
      "The market, in one view.",
    ]) {
      await expect(
        page.getByRole("heading", { name: heading }).first(),
      ).toBeVisible();
    }

    await expect(
      page.getByRole("heading", { name: "Market heatmap" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Today's board" }),
    ).toHaveCount(0);

    for (const heading of REMOVED_SECTIONS) {
      await expect(page.getByRole("heading", { name: heading })).toHaveCount(0);
    }
  });

  test("hero and section links point at real product routes", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("link", { name: "Explore research" }).first(),
    ).toHaveAttribute("href", "/discover");
    await expect(
      page.getByRole("link", { name: "Explore portfolios" }).first(),
    ).toHaveAttribute("href", "/portfolio");
    await expect(
      page.getByRole("link", { name: "View all research" }),
    ).toHaveAttribute("href", "/discover");
    await expect(
      page.getByRole("link", { name: "Explore all model portfolios" }),
    ).toHaveAttribute("href", "https://stockmonk.vercel.app/portfolio");

    const portfolioCard = page.locator('main a[href^="/portfolio/"]').first();
    await expect(portfolioCard).toBeVisible();
    await portfolioCard.click();
    await expect(page).toHaveURL(/\/portfolio\//);
  });

  test("featured company is stable within a day and keeps the watchlist", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });

    const featuredName = await page
      .locator('section[aria-labelledby="company-research-title"] h3')
      .first()
      .innerText();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(
      page
        .locator('section[aria-labelledby="company-research-title"] h3')
        .first(),
    ).toHaveText(featuredName);

    const add = page
      .locator(
        'section[aria-labelledby="company-research-title"] button[aria-label^="Add "]',
      )
      .first();
    const label = (await add.getAttribute("aria-label")) ?? "";
    const ticker = label.replace(/^Add /, "").replace(/ to watchlist$/, "");
    expect(ticker).not.toBe("");

    await add.click();
    const stored = await page.evaluate(() =>
      window.localStorage.getItem("stockmonk:watchlist:v1"),
    );
    expect(stored).toContain(ticker);

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(
      page
        .locator(
          `section[aria-labelledby="company-research-title"] button[aria-label="Remove ${ticker} from watchlist"]`,
        )
        .first(),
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
