import { expect, Page } from "@playwright/test";
import { waitForVisibleOrReload } from "./CommonPage";

export class InvoiceWorkflowPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async navigateInvoiceWorkflow() {
        await this.page.locator("//a[@href='/voucher/voucherstatusindex']").click();
        await expect(this.page).toHaveTitle("Invoice Workflow");
    }
    async searchInvoiceNumber(InvoiceNumber: string) {
        const invoiceLocator = this.page.locator("(//td[contains(text(),'INV') or contains(text(),'CR') or contains(text(),'DN')])[1]");

        //Reload tye page if element not visible from common page
        await waitForVisibleOrReload(this.page, invoiceLocator);

        await this.page.getByRole('textbox', { name: 'Search...' }).fill(InvoiceNumber);
        const pendingStaus = await this.page.locator(`((//tbody[contains(@class,'k-table-tbody')])[2]/tr) [position() =count(//td[normalize-space()='${InvoiceNumber}']/ancestor::tr/preceding-sibling::tr) + 1 ] /td[9]`).innerText();
        console.log("Paid Status is: " + pendingStaus);
        expect(pendingStaus).toBe("Full Paid");
        await this.page.waitForTimeout(2000);
    }

    async verifyInvoiceType(InvoiceType: string) {
        await this.page.locator("//label[.//span[normalize-space()='Invoice Type']]/following-sibling::div//span[contains(text(),'--ALL--')]").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(InvoiceType);
        await this.page.locator(`//span[text()='${InvoiceType}']`).click();
    }
    async filter() {
        await this.page.getByRole('button', { name: 'Filter' }).click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 60000 });
    }

    // Verify Voucher Type column = Invoice
    async verifyInvoiceWorkflowVoucherType() {

        const rows = this.page.locator(
            "//div[contains(@class,'k-grid-content') and contains(@class,'k-virtual-content')]//tbody[contains(@class,'k-table-tbody')]//tr[contains(@class,'k-master-row')]"
        );

        const rowCount = await rows.count();
        console.log(`Total rows found: ${rowCount}`);

        if (rowCount === 0) {
            console.log("ℹ No records found for Invoice Type filter");
            return;
        }

        for (let i = 0; i < rowCount; i++) {

            const cells = rows.nth(i).locator("td");

            // Adjust index if needed based on your grid
            // const voucherNo = (await cells.nth(1).innerText()).trim();
            const voucherType = (await cells.nth(2).innerText()).trim();

            // console.log(
            //     `Row ${i + 1} → VoucherNo: ${voucherNo}, Voucher Type: ${voucherType}`
            // );

            // ✅ ONLY validation required
            expect(voucherType).toBe("Invoice");
        }

        console.log("✅ Invoice Workflow voucher type verification successful");
    }


}