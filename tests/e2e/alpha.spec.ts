import { expect, test } from "@playwright/test";

async function firstLiveReport(page: import("@playwright/test").Page): Promise<string> {
  await page.goto("/alpha", { waitUntil: "networkidle" });
  const href = await page
    .locator('#live article a[href^="/alpha/reports/"]')
    .first()
    .getAttribute("href");
  expect(href).toBeTruthy();
  return href!;
}

async function firstHistoricalReport(
  page: import("@playwright/test").Page,
): Promise<string> {
  await page.goto("/alpha?from=2022-01-01&to=2022-03-31", {
    waitUntil: "networkidle",
  });
  const href = await page
    .locator('#historical article a[href^="/alpha/reports/"]')
    .first()
    .getAttribute("href");
  expect(href).toBeTruthy();
  return href!;
}

test.describe("Alpha recommendations", () => {
  test("renders the Alpha header, live cards and factor breakdown", async ({
    page,
  }) => {
    await page.goto("/alpha", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1, name: "Alpha" })).toBeVisible();
    await expect(
      page.getByText("AI-powered short-term stock opportunities"),
    ).toBeVisible();
    await expect(
      page.getByText(/Research-backed stock recommendations for active investors/i),
    ).toBeVisible();
    await expect(page.getByText(/every 2 weeks/i).first()).toBeVisible();
    await expect(page.getByText(/2 weeks to 2 months/i).first()).toBeVisible();
    await expect(page.getByText("Nov 30, 2026").first()).toBeVisible();

    const live = page.locator("#live article");
    await expect(live.first()).toBeVisible();
    expect(await live.count()).toBeGreaterThan(0);

    const card = live.first();
    await expect(card.getByText(/active/i).first()).toBeVisible();
    for (const label of ["Entry", "Current", "Target", "Stop"]) {
      await expect(card.getByText(label, { exact: false }).first()).toBeVisible();
    }
    await expect(card.getByText(/Risk\/reward/i)).toBeVisible();
    await expect(card.getByText(/Return since recommendation/i)).toBeVisible();
    await expect(card.getByText(/days since recommendation/i)).toBeVisible();
    for (const factor of ["Growth", "Quality", "Valuation", "Technical"]) {
      await expect(card.getByText(factor, { exact: true })).toBeVisible();
    }
    await expect(card.getByText(/Composite/i)).toBeVisible();
    await expect(
      card.getByRole("link", { name: /Read the Alpha report/i }),
    ).toHaveAttribute("href", /^\/alpha\/reports\//);
  });

  test("performance dashboard reports computed metrics and 1Y/3Y/5Y filters", async ({
    page,
  }) => {
    await page.goto("/alpha", { waitUntil: "networkidle" });

    const performance = page.locator("#performance");
    for (const label of [
      "Total recommendations",
      "Winning recommendations",
      "Success rate",
      "Average holding period",
      "Average return / recommendation",
      "Average winning return",
      "Average losing return",
      "Profit factor",
      "Best recommendation",
      "Worst recommendation",
      "Maximum drawdown",
      "Benchmark comparison",
    ]) {
      await expect(performance.getByText(label, { exact: true })).toBeVisible();
    }

    await expect(performance).toContainText(/\d+ closed/);
    const successLabel = performance.getByText("Success rate", { exact: true });
    await expect(successLabel).toBeVisible();
    await expect(successLabel.locator("..")).toContainText(/\d+\.\d%/);
    await expect(performance.getByText("Winning versus losing")).toBeVisible();
    await expect(performance.getByText("Closed performance by segment")).toBeVisible();
    await expect(performance.getByText("By entry year")).toBeVisible();
    await expect(performance.getByText("By sector (5+ trades)")).toBeVisible();
    await expect(performance.getByText("By market capitalisation")).toBeVisible();
    expect(await performance.locator("figure").count()).toBeGreaterThanOrEqual(4);

    await page.getByRole("link", { name: "1Y", exact: true }).first().click();
    await expect(page).toHaveURL(/range=1Y/);
    await expect(
      page.getByRole("link", { name: "1Y", exact: true }).first(),
    ).toHaveAttribute("aria-current", "page");

    await page.getByRole("link", { name: "3Y", exact: true }).first().click();
    await expect(page).toHaveURL(/range=3Y/);
    await expect(
      page.getByRole("link", { name: "3Y", exact: true }).first(),
    ).toHaveAttribute("aria-current", "page");
  });

  test("historical archive filters, paginates and labels simulated records", async ({
    page,
  }) => {
    await page.goto("/alpha?outcome=WIN", { waitUntil: "networkidle" });

    const historical = page.locator("#historical");
    await expect(
      historical.getByText(
        "Reconstructed historical simulation – not originally published",
        { exact: false },
      ),
    ).toBeVisible();
    await expect(historical.getByLabel("Outcome")).toHaveValue("WIN");

    const rows = historical.locator("article");
    await expect(rows).toHaveCount(20);
    await expect(rows.first()).toContainText("WIN");
    await expect(rows.first()).toContainText(/Reconstructed · not originally published/);

    const nextHref = await historical
      .locator('nav[aria-label="Alpha pagination"] a')
      .filter({ hasText: "Next" })
      .getAttribute("href");
    expect(nextHref).toContain("outcome=WIN");
    expect(nextHref).toContain("page=2");

    await page.goto(
      "/alpha?outcome=WIN&sector=Technology&cap=large&returnMin=0&returnMax=100&from=2026-01-01&to=2026-12-31",
      { waitUntil: "networkidle" },
    );
    await expect(page.locator("#historical").getByLabel("Sector")).toHaveValue(
      "Technology",
    );
    await expect(page.locator("#historical").getByLabel("Market cap")).toHaveValue(
      "large",
    );
    const filtered = page.locator("#historical article");
    expect(await filtered.count()).toBeGreaterThan(0);
    await expect(filtered.first()).toContainText("Technology");

    await page.goto("/alpha?from=2020-01-01&to=2020-12-31", {
      waitUntil: "networkidle",
    });
    await expect(
      page.getByText("No closed recommendations match these filters."),
    ).toBeVisible();
  });

  test("historical Alpha Report is an immutable, separate snapshot", async ({
    page,
  }) => {
    const href = await firstHistoricalReport(page);
    await page.goto(href, { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByText(
        "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      page.getByText(/Alpha Report \| Historical Snapshot \| Data as of/),
    ).toBeVisible();
    await expect(page.getByText(/This report is immutable/i)).toBeVisible();

    for (const section of [
      "Investment overview",
      "Company fundamentals",
      "Business quality",
      "Technical analysis",
      "Investment thesis",
      "Valuation and price targets",
      "Historical data sources",
    ]) {
      await expect(
        page.getByRole("heading", { level: 2, name: section }),
      ).toBeVisible();
    }

    await expect(page.getByText("Existing four-factor scorecard")).toBeVisible();
    await expect(page.getByText("Growth", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByText(/SEC (10-K|20-F) filed|Yahoo Finance split-adjusted daily OHLC/i).first(),
    ).toBeVisible();
    await expect(page.getByText(/Report version/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to Alpha/i })).toHaveAttribute(
      "href",
      "/alpha",
    );
    await expect(page).not.toHaveURL(/\/stocks\//);
  });

  test("live Alpha Report carries the paper label and all sections", async ({
    page,
  }) => {
    const href = await firstLiveReport(page);
    await page.goto(href, { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByText("PAPER RECOMMENDATION", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "RECONSTRUCTED HISTORICAL SIMULATION – NOT ORIGINALLY PUBLISHED",
        { exact: true },
      ),
    ).toHaveCount(0);
    await expect(
      page.getByText(/Alpha Report \| Historical Snapshot \| Data as of/),
    ).toBeVisible();
    await expect(page.getByText("Risk / reward", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Up to 60 days").first()).toBeVisible();
    await expect(page.getByText(/target is .* above entry/i).first()).toBeVisible();
  });

  test("mobile Alpha and report layouts do not overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const reportHref = await firstHistoricalReport(page);

    for (const route of ["/alpha", reportHref]) {
      await page.goto(route, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, `${route} horizontal overflow`).toBeLessThanOrEqual(1);
    }

    await page.goto("/alpha", { waitUntil: "networkidle" });
    const cardWidth = await page
      .locator("#live article")
      .first()
      .evaluate((element) => element.getBoundingClientRect().width);
    expect(cardWidth).toBeLessThanOrEqual(390);
  });

  test("validation page shows the baseline retention and one-time OOS", async ({
    page,
  }) => {
    await page.goto("/alpha/validation", { waitUntil: "networkidle" });

    await expect(
      page.getByRole("heading", { level: 1, name: "Alpha weight validation" }),
    ).toBeVisible();
    await expect(page.getByText("Current production profile")).toBeVisible();
    await expect(page.getByText("One-time out-of-sample check")).toBeVisible();
    await expect(page.getByText("Walk-forward selection")).toBeVisible();
    await expect(page.getByText("Train and validation comparison")).toBeVisible();
    await expect(page.getByText("baseline", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Technical 50%").first()).toBeVisible();
  });

  test("desktop navigation exposes Alpha", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width < 1024, "the desktop header nav only renders from 1024px");

    await page.goto("/alpha", { waitUntil: "networkidle" });
    const primary = page.getByRole("navigation", {
      name: "Primary",
      exact: true,
    });
    const alpha = primary.getByRole("link", { name: "Alpha" });
    await expect(alpha).toBeVisible();
    await expect(alpha).toHaveAttribute("aria-current", "page");
  });
});
