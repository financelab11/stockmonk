import { expect, test } from "@playwright/test";

test.describe("navigation", () => {
  test("desktop sidebar and mobile bar expose the research destinations", async ({
    page,
  }) => {
    await page.goto("/discover", { waitUntil: "networkidle" });
    const width = page.viewportSize()?.width ?? 1280;

    if (width >= 1024) {
      const primary = page.getByRole("navigation", { name: "Primary" });
      await expect(
        primary.getByRole("link", { name: "Discover" }),
      ).toBeVisible();
      await expect(
        primary.getByRole("link", { name: "Screener" }),
      ).toBeVisible();
      await expect(
        primary.getByRole("link", { name: "Portfolios" }),
      ).toBeVisible();
      await expect(
        primary.getByRole("link", { name: "Watchlist" }),
      ).toBeVisible();
      const company = page.getByRole("navigation", { name: "Company" });
      await expect(
        company.getByRole("link", { name: "Methodology" }),
      ).toBeVisible();
      await expect(
        company.getByRole("link", { name: "Data sources" }),
      ).toBeVisible();
    } else {
      await page.getByRole("button", { name: "Open navigation" }).click();
      const dialog = page.getByRole("dialog", { name: "Navigation" });
      await expect(
        dialog.getByRole("link", { name: /Watchlist/ }).first(),
      ).toBeVisible();
      await expect(
        dialog
          .getByRole("link", { name: /Research methodology|Methodology/ })
          .first(),
      ).toBeVisible();
    }
  });

  test("global search finds US companies", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const openSearch = page.getByRole("button", {
      name: /Search companies/,
    });
    await openSearch.first().click();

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

    await openSearch.first().click();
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

  test("mobile drawer exposes the research destinations", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 1024, "the drawer only renders below 1024px");

    await page.goto("/portfolio", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Open navigation" }).click();
    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await expect(
      dialog.getByRole("link", { name: /Discover/ }).first(),
    ).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /Screener/ }).first(),
    ).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /Portfolios/ }).first(),
    ).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /Watchlist/ }).first(),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Close navigation" }).click();
    await expect(dialog).toHaveCount(0);
  });
});
