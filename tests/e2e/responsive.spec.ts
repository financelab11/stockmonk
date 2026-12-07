import { expect, test } from "@playwright/test";

test.describe("responsive layout", () => {
  test("no horizontal page overflow on key routes", async ({ page }) => {
    for (const route of [
      "/",
      "/portfolio",
      "/portfolio/ai-infrastructure-leaders?tab=overview",
      "/portfolio/ai-infrastructure-leaders?tab=constituents",
      "/portfolio/ai-infrastructure-leaders/report",
      "/discover",
      "/discover/all-stocks",
      "/alpha",
      "/alpha?range=1Y",
      "/markets",
      "/framework",
      "/stocks/NVDA",
      "/watchlist",
      "/screener",
    ]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${route} horizontal overflow`).toBeLessThanOrEqual(1);
    }
  });

  test("shows the correct navigation for the viewport", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const width = page.viewportSize()?.width ?? 1280;
    const headerNav = page.getByRole("navigation", {
      name: "Primary",
      exact: true,
    });
    const bottomBar = page.getByRole("navigation", {
      name: "Mobile primary",
      exact: true,
    });

    if (width < 1024) {
      await expect(bottomBar).toBeVisible();
      await expect(headerNav).toBeHidden();
      await bottomBar.getByRole("button", { name: "More" }).click();
      await expect(
        page.getByRole("dialog", { name: "More navigation" }),
      ).toBeVisible();
    } else {
      await expect(headerNav).toBeVisible();
      await expect(bottomBar).toBeHidden();
    }
  });

  test("article has a mobile jump menu", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 1024, "mobile TOC is hidden on desktop");
    await page.goto("/stocks/NVDA", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("button", { name: "Sections" }).first(),
    ).toBeVisible();
    await page.getByRole("button", { name: "Sections" }).first().click();
    await expect(
      page.getByRole("link", { name: /Risks and thesis breakers/i }).first(),
    ).toBeVisible();
  });
});
