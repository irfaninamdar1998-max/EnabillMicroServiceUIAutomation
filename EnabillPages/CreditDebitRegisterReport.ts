import { expect, Page, test, TestInfo } from "@playwright/test";


export class CreditDebitReportPage {

    referenceVouchernumber!: string;
    grandTotal!: number;

    readonly page: Page


    constructor(page: Page) {
        this.page = page;

    }

    async NavigateToCreditDebitRegister() {
        await this.page.locator("//a[@href='/rport/commonreportitem/1']").click();
        await expect(this.page.locator("//h2[text()=' Credit & Debit Register']")).toBeVisible();
    }

    async VerifyCreditDebitRegisterDataFilters() {

        await expect(this.page.locator("//span[text()='--All--']")).toBeVisible();
        await expect(this.page.locator("//span[text()=' From Date ']")).toBeVisible();
        await expect(this.page.locator("//span[text()=' To Date ']")).toBeVisible();
        await expect(this.page.locator("//span[text()=' Format ']")).toBeVisible();
    }

    async extractDataFromCreditDebitRegister(DebitNote: string) {
        //download report in excel format and validate the data in excel sheet
        // await this.page.locator("//span[text()='On Screen']").click();
        // await this.page.locator("//span[text()='Excel']").click()
        // const [download] = await Promise.all([
        //     this.page.waitForEvent('download'),
        //     await this.page.locator("//span[normalize-space()='Submit']").click()   // your download button
        // ]);
        // const path = await download.path();
        // console.log('Downloaded file path:', path);

        // await this.page.locator("//span[normalize-space()='Submit']").click();
        //         const frame = this.page
        //             .frameLocator('iframe')     // outer iframe
        //             .frameLocator('iframe')
        //         await expect(frame.locator("//div[text()='Credit & Debit Register Report']")).toBeVisible({ timeout: 60000 });

        //         // ✅ Validate column headers
        //         await expect(frame.getByText('Sr.No')).toBeVisible();
        //         await expect(frame.getByText('Customer Name')).toBeVisible();
        //         await expect(frame.getByText('Credit / Debit Note Date')).toBeVisible();
        //         await expect(frame.locator("//div[text()='Charge']")).toBeVisible();
        //         await expect(frame.getByText('Currency')).toBeVisible();
        //         await expect(frame.getByText('Unit')).toBeVisible();
        //         await expect(frame.locator("//div[text()='Amount']")).toBeVisible();
        //         await expect(frame.getByText('Tax')).toBeVisible();
        //         await expect(frame.locator("//div[text()='Total Amount']")).toBeVisible();
        //         await expect(frame.locator("//div[text()='Invoice No']")).toBeVisible();
        //         await expect(frame.locator(`(//div[text()='${DebitNote}'])[1]`)).toBeVisible();
    }


}
