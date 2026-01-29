import { expect, Page, Locator } from "@playwright/test";

export async function waitForVisibleOrReload(
    page: Page,
    locator: Locator,
    retries: number = 5,
    timeout: number = 5000
) {
    for (let i = 0; i <= retries; i++) {
        try {
            await expect(locator).toBeVisible({ timeout });
            return;
        } catch (error) {
            if (i === retries) {
                throw new Error("Element not visible after page reload retries");
            }
            console.log(`Retry ${i + 1}: Reloading page...`);
            await page.reload({ waitUntil: "networkidle" });
        }
    }
}
