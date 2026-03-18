import { expect, Page, test, TestInfo } from "@playwright/test";


export class SettlementPage {

    referenceVouchernumber!: string;
    grandTotal!: number;

    readonly page: Page

    constructor(page: Page) {
        this.page = page;

    }
    async navigateToSettlemntPage() {
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await this.page.locator("//a[normalize-space()='Settlement']").click();
        await expect(this.page.locator("(//h2[normalize-space()='Settlement Workflow'])[1]")).toBeVisible();
        await this.page.locator("(//button[normalize-space()='Add'])[1]").click();
    }

    async selectCustomerDetails(CustomerName: string) {
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        //Customer Name/Payee *
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='PayeeCustomerID']//span[text()='Select']").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(CustomerName)
        await this.page.locator(`//span[text()='${CustomerName}']`).click();

        // Currency (There are tow currency with same name so we are selecting both and then selecting first one again the gird will be loaded with correct currency if not the system is showing blank data)
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='CurrencyID']//span[text()='Select']").click();
        await this.page.locator("(//span[text()='SAR'])[1]").click();
        await expect(this.page.locator("(//b[normalize-space()='List of Pending Credit Vouchers'])[1]")).toBeVisible({ timeout: 70000 });
    }

    async selectCreditNote(CreditNoteNumber: string) {
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await this.page.locator("(//button[@type='button'])[last()]").click();
        await this.page.locator(`//td[normalize-space()='${CreditNoteNumber}']`).click();
        await expect(this.page.locator("//b[normalize-space()='List of Pending Debit Vouchers']")).toBeVisible({ timeout: 7000 });
    }
    async selectInvoice_debitnoteNumber(InvoiceNumber: string) {
        await this.page.locator("//input[@id='selectAll']").dblclick()
        await this.page.locator(`//td[normalize-space()='${InvoiceNumber}']/preceding-sibling::td[1]/input`).click();
    }
    async SubmitSettlement() {
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await this.page.locator("//span[normalize-space()='Submit']").click();
    }

    async ApproveSettlement() {
        //select first settlement entry
        await this.page.locator("(//kendo-button[@id='edit'])[1]").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await this.page.locator("(//span[normalize-space()='Approve'])[1]").click();
        await expect(this.page.locator("//h2[normalize-space()='Settlement Workflow']")).toBeVisible({ timeout: 7000 });
    }

    async CheckValidation(CreditNoteNumber: string, ExpectedCreditNote: string, ExpectedDebitNote: string) {
        //Credit Note Number
        const ActualCreditNoteNumber = await this.page.locator(`//tbody[@role='rowgroup']/tr[1]/td[text()='${CreditNoteNumber}'][1]`).innerText();
        console.log("Actual Credit Note Number Is: " + ActualCreditNoteNumber);
        await expect(ActualCreditNoteNumber).toBe(ExpectedCreditNote);

        //Debit Note
        const ActualDebitNote = await this.page.locator(`//tbody[@role='rowgroup']/tr[1]/td[text()='${CreditNoteNumber}'][1]/following-sibling::td[1]`).innerText();
        console.log("Acutal Debit Note Number Is: " + ActualDebitNote);
        await expect(ActualDebitNote).toBe(ExpectedDebitNote);

        const SettlementNumber = await this.page.locator("//tbody[@role='rowgroup']/tr[1]/td[2]").innerText();
        console.log("Settlement Number Is: " + SettlementNumber);
    }


}

