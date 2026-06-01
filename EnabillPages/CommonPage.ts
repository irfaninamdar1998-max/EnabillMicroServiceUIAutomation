import { expect, Page, Locator } from "@playwright/test";
import test from "node:test";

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

export async function validateAccountPeriodFromAPI(
    request: any,
    siteName: string,
    invoiceDate: string
): Promise<"OPEN" | "CLOSED"> {

    const response = await request.get(
        "https://msentmnapidemo.logstarerp.com/emn/v1/FinancialYear/GetItem"
    );

    const data = await response.json();

    const period = data.find((item: any) => item.SiteName === siteName);

    if (!period) {
        throw new Error(`❌ No Account Period found for site: ${siteName}`);
    }

    const isActive = period.IsActive;

    const fromDate = new Date(period.FromDate);
    const toDate = new Date(period.ToDate);
    const invDate = new Date(invoiceDate);

    const isInRange = invDate >= fromDate && invDate <= toDate;

    // ✅ FINAL CONDITION
    if (isActive && isInRange) {
        return "OPEN";
    } else {
        return "CLOSED";
    }
}


