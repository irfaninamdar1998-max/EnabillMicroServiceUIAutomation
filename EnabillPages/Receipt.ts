import { expect, Page } from "@playwright/test";


export class ReceiptCreationPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async navigateToReceiptCreationPage() {
        await this.page.locator("//a[@href='/voucher/receiptindex']").click();
        await expect(this.page).toHaveTitle("Receipts Workflow");
        await this.page.getByRole('button', { name: 'Add' }).click();
    }

    async selectCustomeforReceiptCreation(CustomerName: string) {
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='PayeeCustomerID']/span[@unselectable='on']").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(CustomerName);
        await this.page.locator(`//span[normalize-space()='${CustomerName}']`).click();
    }

    async MandaroryFieldsForReceipt(ReceiptType: string, ModeOfReceipt: string, SlipNo: string, Amount: string, InstrumentNo: string) {
        //DayBook
        //await this.page.locator("//input[@aria-label='Filter']").fill(DayBook);
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='DayBookID']//span[text()='Select']").click();
        await this.page.locator("(//span[text()='TEST'])[1]").click();
        //ReceiptType
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='VoucherCatID']/span[@unselectable='on']").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(ReceiptType);
        await this.page.locator(`//span[normalize-space()='${ReceiptType}']`).click();

        //ModeOfReceipt
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='VoucherModeID']/span[@unselectable='on']").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(ModeOfReceipt);
        await this.page.locator(`//span[normalize-space()='${ModeOfReceipt}']`).click();
        //SlipNo
        await this.page.locator("//kendo-textbox[@formcontrolname='SlipNo']/input[@class='k-input-inner']").fill(SlipNo);
        //Amount
        await this.page.locator("//kendo-numerictextbox[@formcontrolname='NetAmount']//input[@role='spinbutton']").fill(Amount);

        //Bank Name
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='InstrumentDetail']//span[contains(text(),'Select')]").click();
        await this.page.locator("//span[text()='Axis Bank']").click();


        //InstrumentNo
        await this.page.locator("//kendo-textbox[@formcontrolname='InstrumentNo']//input[@class='k-input-inner']").fill(InstrumentNo);

        //currency
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='ROXID']/span").click();
        await this.page.locator("(//span[text()='SAR'])[1]").click();
    }

    async selectInvoceNumberFromFlow(InvoiceNumber: string) {
        //unslected defoult invoice
        await this.page.locator("//input[@name='selectAll']").click();
        await this.page.waitForTimeout(2000);
        await this.page.locator("//input[@name='selectAll']").click();
        await this.page.locator(`//td[normalize-space()='${InvoiceNumber}']/preceding-sibling::td[1]`).click();
    }

    async selectInvoceNumber() {
        await this.page.locator("//td[normalize-space()='INV/2025/01231']/preceding-sibling::td[1]").click();
    }

    async saveReceiptCreation() {
        await this.page.getByText('Submit', { exact: true }).click();
        await this.page.waitForTimeout(2000);
    }
    async approveReceiptCreation() {
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => { });
        //opne Newly created receipt
        await this.page.locator("(//kendo-button[@role='button'])[1]").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => { });
        //get in Receipt Number
        const receiptNumber = await this.page.locator("//kendo-textbox[@formcontrolname='VoucherNo']//input").inputValue();
        console.log("Receipt Number Created: " + receiptNumber);
        await this.page.locator("//span[normalize-space()='Approve']").click();
        await this.page.waitForTimeout(2000);
    }





}
