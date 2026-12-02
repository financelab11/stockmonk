import { expect, test } from "@playwright/test";

test.describe("score evidence page", () => {
  test("renders the identity header, chart, factor cards and evidence", async ({
    page,
  }) => {
    await page.goto("/stocks/NVDA/scores", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /NVIDIA/i,
    );
    await expect(page.locator('img[src="/logos/NVDA.png"]')).toBeAttached();
    await expect(page.getByText("Market cap", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Share price", { exact: true }).first(),
    ).toBeVisible();

    const chart = page.getByRole("img", { name: /NVDA share price chart/i });
    await expect(chart).toBeVisible();
    await expect(page.getByRole("button", { name: "1Y" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.getByRole("button", { name: "Candles" }).click();
    await expect(page.getByRole("button", { name: "Candles" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "1D" }).click();
    await expect(
      page.getByText(
        "Daily closes; intraday history is not available for this range.",
      ),
    ).toBeVisible();

    await expect(
      page.getByRole("heading", { name: "Growth" }).first(),
    ).toBeVisible();
    await expect(page.getByText("Revenue growth, 1Y").first()).toBeVisible();
    await expect(page.getByText("Calculation & source").first()).toBeVisible();

    await page.getByRole("link", { name: "Growth", exact: true }).click();
    await expect(page).toHaveURL(/#growth$/);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("keeps the mobile layout readable without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/stocks/NVDA/scores", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("navigation", { name: "Score sections" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "1Y" })).toBeVisible();
    await expect(page.getByRole("button", { name: "200D" })).toBeVisible();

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
    await expect(page.getByText("Revenue growth, 1Y").first()).toBeVisible();
    await expect(page.getByText(/Weak|Poor|Average/).first()).toBeVisible();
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

  test("uses an explicit empty state when a non-research name has no history", async ({
    page,
  }) => {
    await page.goto("/stocks/YMM/scores", { waitUntil: "networkidle" });
    await expect(
      page.getByText(
        "Historical price data is not available for this security yet.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText(/does not fabricate historical/i),
    ).toBeVisible();
    await expect(page.getByText("Market cap", { exact: true })).toBeVisible();
  });
});
