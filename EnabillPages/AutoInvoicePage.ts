import { expect, Page, test, TestInfo } from "@playwright/test";
import { count } from "console";
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import * as path from 'path';
import { waitForVisibleOrReload } from "./CommonPage";



export class AutoInvoicePage {

    referenceVouchernumber!: string;
    grandTotal!: number;

    readonly page: Page

    constructor(page: Page) {
        this.page = page;
    }
    private normalizeInvoice(value: string): string {
        return value.replace(/\s+/g, "").trim();
    }


    async navigateToAutoInvoicePage() {
        await this.page.locator("//a[normalize-space()='Auto Invoice']").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await expect(this.page.locator("//h2[normalize-space()='Auto Invoice Requests Workflow']")).toBeVisible();
        await this.page.locator("(//button[normalize-space()='Add'])[1]").click();
    }
    async selectCustomerForAutoInvoice(Description: string, customerName: string) {
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='CustomerID']//span[text()='Select']").click();
        await this.page.locator(`//input[@aria-label='Filter']`).fill(customerName);
        await this.page.locator(`//span[text()='${customerName}']`).click();
        await this.page.locator("//kendo-textbox[@formcontrolname='Description']//input").fill(Description);
    }
    async selectprocessibleventForAutoInvoice() {
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='EventID']//span[text()='Select']").click();
        await this.page.locator("//span[text()='Container']").click();
    }

    async saveAutoInvoiceCreation() {
        await this.page.locator("//span[normalize-space()='Queue']").click();
        await this.page.waitForTimeout(4000)
        //await expect(this.page.locator("(//h4[normalize-space()='Auto Invoice Generated Vouchers'])[1]")).toBeVisible({ timeout: 70000 });
    }



    // ==================================================
    // Extract Invoice List (ONCE)
    // ==================================================
    async extractAndSaveInvoiceDataAutoInvice(
        sharedFilePath: string
    ): Promise<{
        invoiceNo: string;
        customer: string;
        amount: string;
    }[]> {

        await this.page.locator(".custom-loader")
            .waitFor({ state: "hidden", timeout: 30000 })
            .catch(() => { });

        await this.page.waitForSelector(
            "//h2[   normalize-space()='Manual Invoice Generated Vouchers'   or normalize-space()='Generated Vouchers'   or normalize-space()='Generate Auto Invoice' ]",
            { timeout: 60000 }
        );

        const rows = this.page.locator(
            "//table[contains(@class,'k-grid-table')]//tr[contains(@class,'k-master-row')]"
        );

        const rowCount = await rows.count();
        console.log("Row count:", rowCount);

        const invoices: {
            invoiceNo: string;
            customer: string;
            amount: string;
        }[] = [];

        for (let i = 0; i < rowCount; i++) {

            const row = rows.nth(i);
            const tds = row.locator("td");

            // ✅ 1st column → Invoice No (inside <b>)
            const invoiceNo = this.normalizeInvoice(
                await tds.nth(0).locator("b").innerText()
            );

            // ✅ 2nd column → Customer
            const customer = (await tds.nth(1).innerText()).trim();

            // ✅ 4th column → Amount
            const amount = (await tds.nth(4).innerText()).trim();

            console.log(`Invoice: ${invoiceNo}, Customer: ${customer}, Amount: ${amount}`);

            invoices.push({ invoiceNo, customer, amount });
        }

        const fileContent = invoices
            .map(i =>
                `InvoiceNo=${i.invoiceNo}
        Amount=${i.amount}
        Customer=${i.customer}`
            )
            .join("\n\n");

        fs.writeFileSync(sharedFilePath, fileContent);
        console.log(`✅ Invoice data saved: ${sharedFilePath}`);

        return invoices;
    }

    // -----------------------------
    // Invoice Approval
    // -----------------------------
    async invoiceApprovalAutoInvice(
        approvalStatus: string,
        expectedAmount: string,
        invoiceNumber: string
    ) {

        await this.page.locator(".custom-loader")
            .waitFor({ state: "hidden", timeout: 70000 })
            .catch(() => { });

        const approvalAmount = (
            await this.page.locator(
                "//kendo-formfield[.//span[normalize-space()='Net Amount']]//input"
            ).inputValue()
        ).trim();

        expect(approvalAmount).toBe(expectedAmount);

        await this.page.locator("//span[contains(text(),'Pending')]").click();
        await this.page.locator(`//span[normalize-space()='${approvalStatus}']`).click();
        await this.page.locator("//span[normalize-space()='Update']").click();

        await this.page.locator(".custom-loader")
            .waitFor({ state: "hidden", timeout: 70000 })
            .catch(() => { });

        const statusLocator = this.page.locator(
            `((//tbody[contains(@class,'k-table-tbody')])[2]/tr)
                 [position() = count(//td[normalize-space()='${invoiceNumber}']
                 /ancestor::tr/preceding-sibling::tr) + 1]
                 /td[normalize-space()='Approved']`
        );

        await waitForVisibleOrReload(this.page, statusLocator);
        expect(await statusLocator.innerText()).toBe("Approved");
    }

    // -----------------------------
    // Extract Voucher Charges → Excel
    // -----------------------------
    async extractVoucherChargeDetailsToExcelAutoInvoice(invoiceNo: string) {

        await this.page.locator(".custom-loader")
            .waitFor({ state: "hidden", timeout: 70000 })
            .catch(() => { });

        const rows = this.page.locator("//tr[contains(@class,'k-master-row')]");
        // ✅ wait until at least one row exists
        await expect(rows.first()).toBeVisible({ timeout: 70000 });
        const rowCount = await rows.count();

        if (rowCount === 0) {
            throw new Error("❌ No charge rows found");
        }

        const excelData: any[] = [];

        for (let i = 0; i < rowCount; i++) {
            const texts = (await rows.nth(i).locator("td").allTextContents())
                .map(t => t.trim());

            excelData.push({
                InvoiceNo: invoiceNo,
                Charge: texts[0],
                Unit: texts[1],
                Rate: texts[2],
                Amount: texts[3],
            });
        }

        const safeInvoiceNo = invoiceNo.replace(/[\/\\]/g, "_");
        const outputDir = path.join(process.cwd(), "Voucher_Charges");

        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const filePath = path.join(
            outputDir,
            `Voucher_Charges_${safeInvoiceNo}.xlsx`
        );

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(excelData);
        XLSX.utils.book_append_sheet(workbook, worksheet, "Voucher_Charges");
        XLSX.writeFile(workbook, filePath);

        console.log(`✅ Excel saved: ${filePath}`);
    }

    // ===============================
    // MAIN FLOW: Process ALL invoices
    // ===============================
    async processGeneratedAutoInvoice(
        sharedFilePath: string
    ): Promise<{
        invoiceNo: string;
        amount: string;
        customerName: string;
    }> {

        // 1️⃣ Wait for Generated Vouchers section
        await expect(
            this.page.locator("//h2[   normalize-space()='Manual Invoice Generated Vouchers'   or normalize-space()='Generated Vouchers'   or normalize-space()='Generate Auto Invoice' ]")
        ).toBeVisible({ timeout: 60000 });

        // 2️⃣ Wait for the single generated invoice
        const invoiceCell = this.page.locator(
            "//b[contains(text(),'INV') or contains(text(),'CR')]"
        ).first();

        await expect(invoiceCell).toBeVisible({ timeout: 60000 });

        const invoiceNo = (await invoiceCell.innerText()).trim();

        // 3️⃣ Extract invoice data
        const extractedDataList =
            await this.extractAndSaveInvoiceDataAutoInvice(sharedFilePath);

        const extractedData = extractedDataList.find(
            i => i.invoiceNo === invoiceNo
        );

        if (!extractedData) {
            throw new Error(`Invoice ${invoiceNo} not found`);
        }

        // 4️⃣ Open invoice
        await invoiceCell.click();
        await this.page.waitForTimeout(1500);

        // 5️⃣ Extract charge details
        await this.extractVoucherChargeDetailsToExcelAutoInvoice(invoiceNo);

        // 6️⃣ Approve invoice
        await this.invoiceApprovalAutoInvice(
            'Approved',
            extractedData.amount,
            invoiceNo
        );

        // ✅ NO BACK, NO LOOP, STAY ON SAME SCREEN

        return {
            invoiceNo: extractedData.invoiceNo,
            amount: extractedData.amount,
            customerName: extractedData.customer
        };
    }




}