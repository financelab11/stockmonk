import { expect, test } from "@playwright/test";

test.describe("navigation", () => {
  test("desktop header exposes primary destinations and the More menu", async ({
    page,
  }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width < 1024, "the header nav only renders from 1024px");

    await page.goto("/discover", { waitUntil: "networkidle" });

    const primary = page.getByRole("navigation", {
      name: "Primary",
      exact: true,
    });
    await expect(primary.getByRole("link", { name: "Markets" })).toBeVisible();
    await expect(primary.getByRole("link", { name: "Research" })).toBeVisible();
    await expect(primary.getByRole("link", { name: "Alpha" })).toBeVisible();
    await expect(primary.getByRole("link", { name: "Screener" })).toBeVisible();
    await expect(
      primary.getByRole("link", { name: "Portfolios" }),
    ).toBeVisible();
    await expect(primary.getByRole("link", { name: "Watchlist" })).toHaveCount(
      0,
    );

    await primary.getByRole("button", { name: "More" }).click();
    const more = page.getByRole("dialog", { name: "More navigation" });
    await expect(
      more.getByRole("link", { name: /Watchlist/ }).first(),
    ).toBeVisible();
    await expect(
      more.getByRole("link", { name: /Methodology/ }).first(),
    ).toBeVisible();
    await expect(
      more.getByRole("link", { name: /Data sources/ }).first(),
    ).toBeVisible();
    await expect(more.getByRole("link", { name: /^Markets/ })).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(more).toHaveCount(0);
  });

  test("global search finds US companies", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const openSearch = page
      .getByRole("button", { name: /Search companies/ })
      .filter({ visible: true })
      .first();
    await openSearch.click();

    const dialog = page.getByRole("dialog", {
      name: /Search companies and pages/,
    });
    const input = dialog.getByPlaceholder(
      /Search companies, tickers or pages/i,
    );

    await input.fill("MSFT");
    await expect(
      dialog.getByRole("button", { name: /Microsoft Corporation/ }).first(),
    ).toBeVisible({ timeout: 15_000 });
    await input.press("Enter");
    await expect(page).toHaveURL(/\/stocks\/MSFT/, { timeout: 15_000 });

    await openSearch.click();
    const dialogAgain = page.getByRole("dialog", {
      name: /Search companies and pages/,
    });
    const inputAgain = dialogAgain.getByPlaceholder(
      /Search companies, tickers or pages/i,
    );
    await inputAgain.fill("NVDA");
    await expect(
      dialogAgain.getByRole("button", { name: /NVIDIA Corporation/ }).first(),
    ).toBeVisible({ timeout: 15_000 });
    await inputAgain.press("Enter");
    await expect(page).toHaveURL(/\/stocks\/NVDA/, { timeout: 15_000 });
  });

  test("mobile bottom bar exposes primary destinations and the More sheet", async ({
    page,
  }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 1024, "the bottom bar only renders below 1024px");

    await page.goto("/portfolio", { waitUntil: "networkidle" });

    const bar = page.getByRole("navigation", {
      name: "Mobile primary",
      exact: true,
    });
    await expect(bar.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(bar.getByRole("link", { name: "Research" })).toBeVisible();
    await expect(bar.getByRole("link", { name: "Alpha" })).toBeVisible();
    await expect(bar.getByRole("link", { name: "Screener" })).toBeVisible();
    await expect(bar.getByRole("link", { name: "Portfolios" })).toBeVisible();

    await bar.getByRole("button", { name: "More" }).click();
    const sheet = page.getByRole("dialog", { name: "More navigation" });
    await expect(
      sheet.getByRole("link", { name: /Markets/ }).first(),
    ).toBeVisible();
    await expect(
      sheet.getByRole("link", { name: /Watchlist/ }).first(),
    ).toBeVisible();
    await expect(
      sheet.getByRole("link", { name: /Methodology/ }).first(),
    ).toBeVisible();

    await sheet.getByRole("button", { name: "Close navigation" }).click();
    await expect(sheet).toHaveCount(0);
  });
});
