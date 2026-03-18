import { expect, Page } from '@playwright/test';
import { measureActionTime } from '../helpers/performancehelper';
import { timingSafeEqual } from 'node:crypto';
import { time } from 'node:console';

export class NavigationPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async SearchNavigationPage(SearchNavigation: string) {
        // await this.page.getByRole("img", { name: "Enabill Logo" }).click();
        await this.page.getByRole('searchbox', { name: 'searchbar' }).fill(SearchNavigation)
        await expect.soft(this.page.getByRole('link', { name: SearchNavigation })).toBeVisible({ timeout: 60000 });
    }
    async chnagesite(site: string) {
        // await this.page.waitForTimeout(5000);
        await this.page.locator("//ng-select[contains(@placeholder,'Select Site')]//input[contains(@role,'combobox')]").click();
        await this.page.getByText(site, { exact: true }).click();
        await expect.soft(this.page.locator('span').filter({ hasText: site }).first()).toBeVisible();
        await this.page.waitForTimeout(5000);
        //  await this.page.locator("//section[@class='carousel-section ng-tns-c3459943013-0 ng-star-inserted']//span[2]").click();
        await expect.soft(this.page.getByRole('heading', { name: 'Invoice & Receipts' })).toBeVisible();
        // await expect.soft(this.page.getByRole('heading', { name: 'Enabill Admin' })).toBeVisible();
        await expect.soft(this.page.getByRole('heading', { name: 'MIS & Reports' })).toBeVisible();
        await expect.soft(this.page.getByRole('heading', { name: 'Billing Contracts' })).toBeVisible();

    }

    async navigatetoInvoiceandReceiptservice() {

        // Measure time from login click to expected title
        await measureActionTime(
            this.page,
            async () => {
                // First element: Click login button
                await this.page.getByRole('heading', { name: 'Invoice & Receipts' }).click();

            },
            async () => {
                // Second element: Wait for expected title
                await expect(
                    this.page.getByRole('heading', { name: 'Authorization in Progress...' })
                ).toBeVisible({ timeout: 60000 });

            },
            'Check Navigation From Home To Invoce and receipting',
        );
        await expect.soft(this.page.locator("//h2[normalize-space()='Invoice Workflow']")).toBeVisible({ timeout: 60000 });
        // await expect.soft(this.page.locator('app-nav-right')).toContainText(Terminal);
    }

    async navigatetoAdministration() {
        await this.page.locator("//span[@class='carousel-dot ng-tns-c3459943013-0 ng-star-inserted active']").click();
        await this.page.getByRole('heading', { name: 'Billing Admin' }).click();
    }
    async navigatetoContract() {
        await this.page.getByRole('heading', { name: 'Billing Contracts' }).click();

    }

    async navigatetoReports() {
        await this.page.getByRole('heading', { name: 'MIS & Reports' }).click();
    }


}