import { expect, test } from "@playwright/test";

test.describe("score evidence page", () => {
  test("renders the financial intelligence layout and progressive evidence", async ({
    page,
  }) => {
    await page.goto("/stocks/NVDA/scores", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /NVIDIA/i,
    );
    await expect(page.locator('img[src="/logos/NVDA.png"]')).toBeAttached();
    await expect(page.getByText(/Market cap/).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Add.*watchlist/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Set alert" })).toBeVisible();

    const chart = page.getByRole("img", { name: /NVDA share price chart/i });
    await expect(chart).toBeVisible();
    await expect(page.getByRole("button", { name: "1Y" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "3Y" }).click();
    await expect(page.getByRole("button", { name: "3Y" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "1D" }).click();
    await expect(
      page.getByText("Daily closes; intraday history is not available."),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "What the evidence says" }),
    ).toBeVisible();
    await expect(page.getByText(/Methodology 2\.1\.0/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Full methodology/ }),
    ).toBeVisible();
    const growthRow = page.locator("#overview details").first();
    await growthRow.locator(":scope > summary").click();
    await expect(page.getByText("Revenue growth, 1Y").first()).toBeVisible();
    await expect(page.getByText("Contribution").first()).toBeAttached();
    await expect(
      page.getByText("Methodology and sources for these metrics").first(),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "The business behind the score" }),
    ).toBeVisible();
    await expect(page.getByText("Revenue and growth")).toBeVisible();
    await expect(page.getByText("Profit and EPS growth")).toBeVisible();
    await expect(page.getByText("Margin structure")).toBeVisible();
    await expect(
      page.getByText("Cash generation", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Is the business growing?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What is the market paying?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Is momentum improving?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What stands out" }),
    ).toBeVisible();
    await expect(page.getByText("Strengths", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Areas to watch", { exact: true }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Financials", exact: true }).click();
    await expect(page).toHaveURL(/#financials$/);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("keeps the chart-led layout readable on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/stocks/NVDA/scores", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("navigation", { name: "Score sections" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "5Y" })).toBeVisible();
    await expect(page.getByText("Revenue and growth")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "1M" }).first(),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("handles a loss-making company with negative growth", async ({
    page,
  }) => {
    await page.goto("/stocks/QBTS/scores", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /D-Wave/i,
    );
    await expect(
      page.getByRole("heading", { name: "What the evidence says" }),
    ).toBeVisible();
    await expect(page.getByText("What stands out")).toBeVisible();
    await expect(
      page.getByText("Areas to watch", { exact: true }),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("shows an incomplete composite without hiding the evidence", async ({
    page,
  }) => {
    await page.goto("/stocks/VKTX/scores", { waitUntil: "networkidle" });
    await expect(
      page.getByText("Incomplete", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("Factors used", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Valuation", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("N/A").first()).toBeVisible();
  });

  test("renders full evidence for a non-research name with annual statements", async ({
    page,
  }) => {
    await page.goto("/stocks/LKNCY/scores", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Luckin Coffee/i,
    );
    await expect(
      page.getByRole("heading", { name: "The business behind the score" }),
    ).toBeVisible();
    await expect(page.getByText("Revenue and growth")).toBeVisible();
    await expect(page.getByText("Profit and EPS growth")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What is the market paying?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Is momentum improving?" }),
    ).toBeVisible();
    await expect(
      page.getByText("Historical financial statements are not available"),
    ).toHaveCount(0);
    await expect(page.getByText(/Data sources:/)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("adds valuation history for a non-research name with multiples", async ({
    page,
  }) => {
    await page.goto("/stocks/CARG/scores", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /CarGurus/i,
    );
    await expect(page.getByText("Revenue and growth")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Current multiple vs its own history",
      }),
    ).toBeVisible();
    await expect(page.getByText("Multiple history")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Is momentum improving?" }),
    ).toBeVisible();
  });

  test("uses recent quarterly filings when annual statements are not available", async ({
    page,
  }) => {
    await page.goto("/stocks/AADX/scores", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Applied Aerospace/i,
    );
    await expect(
      page.getByText("Recent quarterly performance", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Revenue by quarter")).toBeVisible();
    await expect(page.getByText("Profit by quarter")).toBeVisible();
    await expect(
      page.getByText(/Annual statements are not yet available/i),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("serves the ROOT ticker with its score evidence", async ({ page }) => {
    await page.goto("/stocks/ROOT/scores", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Root, Inc/i,
    );
    await expect(page.getByText("Revenue and growth")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "What the evidence says" }),
    ).toBeVisible();
  });

  test("is explicit when a market-only name has no statements", async ({
    page,
  }) => {
    await page.goto("/stocks/ABVN/scores", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("img", { name: /ABVN share price chart/i }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Neither annual nor quarterly statements are available for this listing in the current dataset.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText("No reported statements are present for this listing."),
    ).toBeVisible();
    await expect(page.getByText(/Market cap/).first()).toBeVisible();
  });
});
