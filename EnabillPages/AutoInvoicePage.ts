import { expect, Page, test, TestInfo } from "@playwright/test";



export class AutoInvoicePage {

    referenceVouchernumber!: string;
    grandTotal!: number;

    readonly page: Page

    constructor(page: Page) {
        this.page = page;
    }

    async navigateToAutoInvoicePage() {
        await this.page.locator("//a[normalize-space()='Auto Invoice']").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await expect(this.page.locator("//h2[normalize-space()='Auto Invoice Requests Workflow']")).toBeVisible();
        await this.page.locator("(//button[normalize-space()='Add'])[1]").click();
    }

    async selectCustomerForAutoInvoice(Description: string, customerName: string) {
        await this.page.getByLabel('Description *', { exact: true }).fill(Description);
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='CustomerID']//span[text()='Select']").click();
        await this.page.locator(`//input[@aria-label='Filter']`).fill(customerName);
        await this.page.locator(`//span[text()='${customerName}']`).click();
    }
    async selectprocessibleventForAutoInvoice() {
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='EventID']//span[text()='Select']").click();
        await this.page.locator("//span[text()='Container']").click();
    }

    async saveAutoInvoiceCreation() {
        await this.page.locator("//span[normalize-space()='Queue']").click();
        //b[text()='100%']
    }








}