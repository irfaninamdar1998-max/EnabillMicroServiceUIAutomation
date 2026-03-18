import { expect, Page, test, TestInfo } from "@playwright/test";
import { stringify } from "querystring";
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import * as path from 'path';
import { waitForVisibleOrReload } from "./CommonPage";




export class PeriodicVoucher {

    referenceVouchernumber!: string;
    grandTotal!: number;

    readonly page: Page

    constructor(page: Page) {
        this.page = page;
    }

    private normalizeInvoice(value: string): string {
        return value.replace(/\s+/g, "").trim();
    }

    async navigateToPeriodicVoucher() {
        await this.page.locator("//a[normalize-space()='Periodic Invoice Request']").click();
        await expect.soft(this.page.locator("//h2[normalize-space()='Periodic Invoice Requests Workflow']")).toBeVisible();
    }

    async OpenPeriodicCharges(customerName: string) {
        await this.page.locator(`//tr[td[normalize-space()='${customerName}']]//i[contains(@class,'fa-edit')]`).click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => { });
        await expect.soft(this.page.locator("//h2[normalize-space()='Periodic Invoice Parked Charges']")).toBeVisible();
    }


    async SearchTriggersThroughBooking(BooingNumber: string) {
        await this.page.locator("(//span[text()='--ALL--'])[2]").click();
        await this.page.getByRole('searchbox', { name: 'Filter' }).fill(BooingNumber);
        await this.page.locator(`//span[normalize-space()='${BooingNumber}']`).click();
        await this.page.locator("//button[normalize-space()='Filter']").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => { });
    }

    async SelectAllTrigger() {
        const checkboxes = this.page.locator("//input[@class='customCheckBtn ng-star-inserted']");
        const count = await checkboxes.count();

        for (let i = 0; i < count; i++) {
            await checkboxes.nth(i).click();
        }
    }

    async SubmitPeriodicCharges() {
        await this.page.getByText('Submit', { exact: true }).click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => { });
    }

    async ParkChargesPeriodicly() {
        await expect(this.page.locator("//span[contains(text(),'Bill Now')]")).toBeVisible();
        await this.page.locator("(//input[@type='checkbox'])[1]").click();
    }






    // ==================================================
    // Extract Invoice List (ONCE)
    // ==================================================
    async extractAndSaveInvoiceDataPeriodic(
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
            "//h2[normalize-space()='Manual Invoice Generated Vouchers' or normalize-space()='Generated Vouchers']",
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
            const amount = (await tds.nth(3).innerText()).trim();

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
    async invoiceApprovalPeriodic(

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


        // await this.page.locator("//span[contains(text(),'Pending')]").click();
        // await this.page.locator(`//span[normalize-space()='${approvalStatus}']`).click();
        // await this.page.locator("//span[normalize-space()='Update']").click();

        await this.page.locator(".custom-loader")
            .waitFor({ state: "hidden", timeout: 70000 })
            .catch(() => { });

        // const statusLocator = this.page.locator(
        //     `((//tbody[contains(@class,'k-table-tbody')])[2]/tr)
        //      [position() = count(//td[normalize-space()='${invoiceNumber}']
        //      /ancestor::tr/preceding-sibling::tr) + 1]
        //      /td[normalize-space()='Approved']`
        // );

        // await waitForVisibleOrReload(this.page, statusLocator);
        // expect(await statusLocator.innerText()).toBe("Approved");
    }

    // -----------------------------
    // Extract Voucher Charges → Excel
    // -----------------------------
    async extractVoucherChargeDetailsToExcelPeriodic(invoiceNo: string) {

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

    // -----------------------------
    // MAIN FLOW: Process ALL invoices
    // -----------------------------
    async processAllGeneratedInvoicesPeriodic(
        sharedFilePath: string
    ): Promise<{
        invoiceNo: string;
        amount: string;
        customerName: string;
    }[]> {

        const processedInvoices: {
            invoiceNo: string;
            amount: string;
            customerName: string;
        }[] = [];

        const processedInvoiceNos = new Set<string>();

        await expect(
            this.page.locator(
                "//h2[normalize-space()='Manual Invoice Generated Vouchers' or normalize-space()='Generated Vouchers']"
            )
        ).toBeVisible({ timeout: 60000 });

        await this.page.waitForSelector(
            "//b[contains(text(),'INV') or contains(text(),'CR')]",
            { timeout: 60000 }
        );

        const invoiceListUrl = this.page.url();

        for (; ;) {

            await this.page.locator(".custom-loader")
                .waitFor({ state: "hidden", timeout: 50000 })
                .catch(() => { });

            const invoiceCells = this.page.locator(
                "//b[contains(text(),'INV') or contains(text(),'CR')]"
            );

            const count = await invoiceCells.count();
            if (count === 0) break;

            let invoiceCell: any = null;
            let invoiceNo = "";

            for (let i = 0; i < count; i++) {
                const cell = invoiceCells.nth(i);
                const inv = (await cell.innerText()).trim();

                if (!processedInvoiceNos.has(inv)) {
                    invoiceCell = cell;
                    invoiceNo = inv;
                    break;
                }
            }

            if (!invoiceCell) break;

            const extractedDataList =
                await this.extractAndSaveInvoiceDataPeriodic(sharedFilePath);

            const extractedData = extractedDataList.find(
                i => i.invoiceNo === invoiceNo
            );

            if (!extractedData) {
                throw new Error(`Invoice ${invoiceNo} not found`);
            }

            processedInvoices.push({
                invoiceNo: extractedData.invoiceNo,
                amount: extractedData.amount,
                customerName: extractedData.customer
            });

            await invoiceCell.click();
            await this.page.waitForTimeout(1500);

            await this.extractVoucherChargeDetailsToExcelPeriodic(invoiceNo);

            await this.invoiceApprovalPeriodic(
                extractedData.amount,
                invoiceNo
            );

            processedInvoiceNos.add(invoiceNo);

            await this.page.goto(invoiceListUrl);
        }

        return processedInvoices;
    }
}
