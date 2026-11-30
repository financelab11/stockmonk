import { expect, test } from "@playwright/test";

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

test.describe("mobile PWA install prompt", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    userAgent: IPHONE_UA,
    isMobile: true,
    hasTouch: true,
    storageState: { cookies: [], origins: [] },
  });

  test("shows iOS instructions, returns after a minute, and can be dismissed", async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto("/", { waitUntil: "networkidle" });
    await page.clock.fastForward(2000);

    const dialog = page.getByRole("dialog", { name: "Install Stockmonk" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Add to Home Screen" }).click();
    await expect(dialog.getByText("Add to Home Screen").last()).toBeVisible();

    await dialog.getByRole("button", { name: "Not now" }).click();
    await expect(dialog).toHaveCount(0);

    await page.clock.fastForward(61_000);
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Don't show again" }).click();
    await page.clock.fastForward(61_000);
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("desktop PWA install prompt", () => {
  test.use({
    viewport: { width: 1440, height: 1000 },
    userAgent: DESKTOP_UA,
  });

  test("does not appear on desktop", async ({ page }) => {
    await page.clock.install();
    await page.goto("/", { waitUntil: "networkidle" });
    await page.clock.fastForward(2000);
    await expect(
      page.getByRole("dialog", { name: "Install Stockmonk" }),
    ).toHaveCount(0);
  });
});
