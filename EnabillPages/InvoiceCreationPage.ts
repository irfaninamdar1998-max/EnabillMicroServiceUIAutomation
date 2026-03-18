import { expect, Page } from "@playwright/test";
import { count } from "console";
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import * as path from 'path';
import { waitForVisibleOrReload } from "./CommonPage";


export let InvoiceContext = {
    invoiceNo: '',
    amount: '',
    customerName: '',
};

export class InvoiceCreationPage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    // ✅ KEEP HELPER METHODS HERE
    private toNumber(value: string | null): number {
        if (!value) return 0;
        return Number(value.replace(/,/g, '').trim()) || 0;
    }
    // Navigate To Invoice Creation Page
    async navigateToInvoiceCreationPage(Title: string) {
        await this.page.getByRole('link', { name: 'Manual Invoice Request' }).click();
        await expect(this.page).toHaveTitle(Title);
        await this.page.locator("//button[normalize-space()='Add']").click();
    }

    // Select Customer
    async selectCustomer(CustomerName: string) {
        await this.page.locator("(//span[@class='k-input-value-text'][normalize-space()='--ALL--'])[1]").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(CustomerName);
        await this.page.locator(`//span[normalize-space()='${CustomerName}']`).click();

    }
    // Select Customer
    async SearchTriggersThroughBooking(BooingNumber: string) {
        await this.page.locator("(//span[contains(text(),'--All--')])[1]").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(BooingNumber);
        await this.page.locator(`//span[normalize-space()='${BooingNumber}']`).click();
    }


    async checkTriggers() {
        await expect(this.page.locator("(//td[text()=' No records available. '])[1]")).toBeVisible({ timeout: 7000 });
    }

    // Select event and go to details
    async selectEventAndGoToDetails(description: string, CustomerName: string) {
        await this.page.locator("//button[normalize-space()='Show pending events']").click();
        await expect(this.page.locator(`//tbody/tr[1]/td[text()='${CustomerName}']`)).toBeVisible();
        await this.page.locator("(//input[@type='checkbox'])[1]").click();
        await this.page.locator("//button[normalize-space()='Add']").click();

        await this.page.locator("//kendo-textbox[@formcontrolname='Description']//input").fill(description);

        await this.page.locator("//span[normalize-space()='Next']").click();
    }

    // Select event and go to details
    async selectEventAndGoToDetails1(description: string) {
        await this.page.locator("//button[normalize-space()='Show pending events']").click();
        await this.page.waitForTimeout(2000);
        await this.page.locator("(//input[@type='checkbox'])[1]").click();
        await this.page.locator("//button[normalize-space()='Add']").click();

        await this.page.locator("//kendo-textbox[@formcontrolname='Description']//input").fill(description);

        await this.page.locator("//span[normalize-space()='Next']").click();
    }

    // Navigate to invoice details
    async goToInvoiceDetails() {
        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 60000 });
        await expect.soft(this.page.getByText('Bill Now', { exact: true })).toBeVisible({ timeout: 60000 });
        await this.page.locator("//span[normalize-space()='Next']").click();
    }

    // Invoice generated Screen
    async extractAndSaveInvoiceData(sharedFilePath: string): Promise<{
        invoiceNo: string;
        customer: string;
        amount: string;
    }[]> {

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 30000 })
            .catch(() => { });

        await this.page.waitForSelector("//h2[   normalize-space()='Manual Invoice Generated Vouchers'   or normalize-space()='Generated Vouchers'   or normalize-space()='Generate Auto Invoice' ]");

        const rows = this.page.locator(
            "//table[contains(@class,'k-grid-table')]//tr[contains(@class,'k-master-row')]"
        );

        const rowCount = await rows.count();
        console.log('Row count:', rowCount);

        const invoices: {
            invoiceNo: string;
            customer: string;
            amount: string;
        }[] = [];

        for (let i = 0; i < rowCount; i++) {
            const cells = rows.nth(i).locator('td');
            const texts = (await cells.allTextContents()).map(t => t.trim());

            const invoiceNo = texts[0];
            const customer = texts[1];
            const template = texts[2];
            const currency = texts[3];
            const amount = texts[4];

            // ✅ YOUR LOG — NOT REMOVED
            console.log(
                `Voucher No: ${invoiceNo}, Customer: ${customer}, Template: ${template}, Currency: ${currency}, Amount: ${amount}`
            );

            invoices.push({
                invoiceNo,
                customer,
                amount
            });
        }

        // ✅ WRITE FILE ONCE (AFTER LOOP)
        const fileContent = invoices
            .map(i =>
                `InvoiceNo=${i.invoiceNo}
                 Amount=${i.amount}
                 Customer=${i.customer}`
            )
            .join('\n\n');

        fs.writeFileSync(sharedFilePath, fileContent);

        console.log(`✅ Invoice data saved to file:\n${fileContent}`);

        // ✅ RETURN AFTER LOOP
        return invoices;
    }

    // Approve invoice
    async invoiceApproval(approvalStatus: string, expectedAmount: string, InvoceNumber: string, rejectReason?: string) {

        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });

        // Example: amount shown in approval screen
        const approvalAmount = (
            await this.page.locator("//kendo-formfield[.//span[normalize-space()='Net Amount']]//input").inputValue()).trim();

        console.log(`Approval Amount: ${approvalAmount}`);
        // console.log(`Expected Amount: ${expectedAmount}`);
        // expect(approvalAmount).toBe(expectedAmount);

        await expect(this.page.locator("//span[contains(text(),'Pending')]")).toBeVisible({ timeout: 15000 });
        await this.page.locator("//span[contains(text(),'Pending')]").click();
        await this.page.locator(`//span[normalize-space()='${approvalStatus}']`).click();

        // 🔴 ONLY IF REJECTED → SELECT REJECT REASON
        if (approvalStatus.toLowerCase() === 'rejected') {

            if (!rejectReason) {
                throw new Error('❌ Reject reason is mandatory when status is Rejected');
            }

            // Example: Reject Reason dropdown
            await this.page.locator("//kendo-dropdownlist[@formcontrolname='ReasonID']//span[text()='Select']").click();
            await this.page.locator("//span[normalize-space()='Reason 1']").click();
            await this.page.locator("//kendo-textarea[@formcontrolname='Remarks']/textarea").fill(rejectReason);
            console.log(`🚫 Rejected with reason: ${rejectReason}`);
        }

        //Update Button
        await this.page.locator("//kendo-button[@role='button'][2]").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });

        const statusLocator = await this.page.locator(`((//tbody[contains(@class,'k-table-tbody')])[2]/tr) [position() =count(//td[normalize-space()='${InvoceNumber}']/ancestor::tr/preceding-sibling::tr) + 1 ] /td[normalize-space()='Approved']`);
        await waitForVisibleOrReload(this.page, statusLocator);
        const statusText = await statusLocator.innerText();

        console.log(`Invoice Status: ${statusText}`);
        expect(statusText).toBe(approvalStatus);
    }

    // ===============================
    // Extract Voucher Charges → Excel
    // ===============================
    async extractVoucherChargeDetailsToExcel(invoiceNo: string) {

        // ---------- your existing extraction logic ----------
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });

        const rows = this.page.locator("//tr[contains(@class,'k-master-row')]");

        // ✅ wait until at least one row exists
        await expect(rows.first()).toBeVisible({ timeout: 70000 });
        const rowCount = await rows.count();

        if (rowCount === 0) {
            throw new Error('❌ No charge rows found – Excel will be blank');
        }

        const excelData: any[] = [];

        for (let i = 0; i < rowCount; i++) {
            const texts = (await rows.nth(i).locator('td').allTextContents())
                .map(t => t.trim());

            excelData.push({
                InvoiceNo: invoiceNo,
                Charge: texts[0],
                Unit: texts[1],
                Rate: texts[2],
                Amount: texts[3],
            });
        }
        // ----------------------------------------------------

        // ✅ Sanitize invoice number (IMPORTANT)
        const safeInvoiceNo = invoiceNo.replace(/[\/\\]/g, '_');

        // ✅ PROJECT ROOT → Voucher_Charges
        const outputDir = path.join(
            process.cwd(),      // project root
            'Voucher_Charges'   // your custom folder
        );

        // ✅ Create folder if not exists
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const filePath = path.join(
            outputDir,
            `Voucher_Charges_${safeInvoiceNo}.xlsx`
        );

        console.log('📄 Writing Excel to:', filePath);

        const workbook = XLSX.utils.book_new();
        const worksheet = XLSX.utils.json_to_sheet(excelData, {
            header: ['InvoiceNo', 'Charge', 'Unit', 'Rate', 'Amount'],
        });

        XLSX.utils.book_append_sheet(workbook, worksheet, 'Voucher_Charges');
        XLSX.writeFile(workbook, filePath);

        console.log(`✅ Excel saved at: ${filePath}`);
    }

    // ===============================
    // MAIN FLOW: Process ALL invoices
    // ===============================
    async processAllGeneratedInvoices(
        sharedFilePath: string,
        approvalStatus: string,
        rejectReason?: string
    ): Promise<{
        invoiceNo: string;
        amount: string;
        customerName: string;
    }[]> {

        const processedInvoices = [];
        const processedInvoiceNos = new Set<string>(); // ✅ ONLY ADDITION

        // 🔥 CRITICAL WAIT – page heading
        await expect(
            this.page.locator("//h2[   normalize-space()='Manual Invoice Generated Vouchers'   or normalize-space()='Generated Vouchers'   or normalize-space()='Generate Auto Invoice' ]")
        ).toBeVisible({ timeout: 60000 });

        // 🔥 CRITICAL WAIT – at least one invoice
        await this.page.waitForSelector(
            "//b[contains(text(),'INV') or contains(text(),'CR')]",
            { timeout: 60000 }
        );

        await expect(
            this.page.locator("//table[@role='presentation']//tbody//tr[1]/td[1]")
        ).toBeVisible({ timeout: 15000 });

        const invoiceListUrl = this.page.url();
        console.log('AutoInvice Number :' + invoiceListUrl)

        for (; ;) {

            await this.page.locator('.custom-loader')
                .waitFor({ state: 'hidden', timeout: 50000 })
                .catch(() => { });

            const invoiceCells = this.page.locator(
                "//b[contains(text(),'INV') or contains(text(),'CR')]"
            );

            const count = await invoiceCells.count();
            if (count === 0) break;

            let invoiceCell = null;
            let invoiceNo = '';

            // ✅ PICK FIRST *UNPROCESSED* INVOICE
            for (let i = 0; i < count; i++) {
                const cell = invoiceCells.nth(i);
                const inv = (await cell.innerText()).trim();

                if (!processedInvoiceNos.has(inv)) {
                    invoiceCell = cell;
                    invoiceNo = inv;
                    break;
                }
            }

            if (!invoiceCell) {
                console.log("All invoices already processed");
                break;
            }

            console.log(`Processing Invoice: ${invoiceNo}`);

            // ✅ EXTRACT FROM LIST PAGE (UNCHANGED)
            const extractedDataList = await this.extractAndSaveInvoiceData(sharedFilePath);

            const extractedData = extractedDataList.find(
                i => i.invoiceNo === invoiceNo
            );

            if (!extractedData) {
                throw new Error(`Invoice ${invoiceNo} not found in list data`);
            }

            InvoiceContext.invoiceNo = extractedData.invoiceNo;
            InvoiceContext.amount = extractedData.amount;
            InvoiceContext.customerName = extractedData.customer;

            processedInvoices.push({
                invoiceNo: InvoiceContext.invoiceNo,
                amount: InvoiceContext.amount,
                customerName: InvoiceContext.customerName
            });

            // ✅ CLICK (UNCHANGED)
            await invoiceCell.click();
            await this.page.waitForTimeout(1500);

            // ✅ DETAIL PAGE ACTIONS (UNCHANGED)
            await this.extractVoucherChargeDetailsToExcel(invoiceNo);

            await this.invoiceApproval(
                approvalStatus,
                InvoiceContext.amount,
                invoiceNo,
                rejectReason
            );

            console.log(`✅ Invoice Approved: ${invoiceNo}`);

            // ✅ MARK AS DONE (ONLY LOGIC ADDITION)
            processedInvoiceNos.add(invoiceNo);

            // 🔙 BACK TO LIST (UNCHANGED)
            await this.page.goto(invoiceListUrl);

            await expect(
                this.page.locator("//table[@role='presentation']//tbody//tr[1]/td[1]")
            ).toBeVisible({ timeout: 20000 });
        }

        console.log(`🎉 All invoices processed successfully`);
        return processedInvoices;
    }

    async CaluculateChargesOnAdvanceScreen() {
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });

        const showBtn = this.page.locator("//button[contains(text(),'Show')]");

        await showBtn.scrollIntoViewIfNeeded();
        await expect.soft(showBtn).toBeVisible({ timeout: 20000 });

        const rows = this.page.locator("//table/tbody/tr[contains(@class,'k-table-row')]");
        await expect.soft(rows.first()).toBeVisible({ timeout: 20000 });

        const rowCount = await rows.count();
        console.log("Total rows:", rowCount);

        // 🔹 LAST ROW → UI GRAND TOTAL
        const lastRow = rows.nth(rowCount - 1);
        await this.page.locator("(//table/tbody/tr[last()][contains(@class,'k-table-row')]/td[13])").waitFor({ state: 'visible', timeout: 30000 });

        const uiGrandTotal = this.toNumber(
            await this.page.locator("//table/tbody/tr[last()][contains(@class,'k-table-row')]/td[13]").textContent()
        );
        console.log("UI Grand Total (last row):", uiGrandTotal);

        let calculatedGrandTotal = 0;

        // 🔹 LOOP: skip FIRST & LAST row
        for (let i = 1; i < rowCount - 1; i++) {
            const row = rows.nth(i);

            const Charge = String((await row.locator('xpath=./td[3]').textContent())?.trim());
            const unit = this.toNumber(await row.locator('xpath=./td[4]').textContent());
            const rate = this.toNumber(await row.locator('xpath=./td[5]').textContent());
            const amount = this.toNumber(await row.locator('xpath=./td[6]').textContent());
            const discount = this.toNumber(await row.locator('xpath=./td[8]').textContent());
            const waiver = this.toNumber(await row.locator('xpath=./td[9]').textContent());
            const netAmount = this.toNumber(await row.locator('xpath=./td[10]').textContent());
            const taxRate = this.toNumber(await row.locator('xpath=./td[11]').textContent());
            const tax = this.toNumber(await row.locator('xpath=./td[12]').textContent());
            const total = this.toNumber(await row.locator('xpath=./td[13]').textContent());

            console.log(
                `Row ${i + 1} | ` +
                `Charge: ${Charge}, Unit: ${unit}, Rate: ${rate} | ` +
                `Amount: ${amount} (Expected Amount: ${unit * rate}) | ` +
                `Net: ${netAmount} (Expected Net Amount After Discount: ${amount - discount - waiver}) | ` +
                `Tax: ${tax} (Expected Tax: ${(netAmount * taxRate) / 100}) | ` +
                `Total: ${total} (Expected Grand Total After Tax: ${netAmount + tax})`
            );

            expect(amount).toBe(unit * rate);
            expect(netAmount).toBe(amount - discount - waiver);
            expect(tax).toBe((netAmount * taxRate) / 100);
            expect(total).toBe(netAmount + tax);

            calculatedGrandTotal += total;
        }

        console.log("Calculated Grand Total:", calculatedGrandTotal);
        console.log("UI Grand Total:", uiGrandTotal);

        // ✅ FINAL ASSERTION
        expect.soft(calculatedGrandTotal).toBe(uiGrandTotal);
    }
    async submitCharges() {
        await this.page.locator("//span[normalize-space()='Submit']").click();
    }

    async ChangeCustomer(customer: string, changeCustomer: string) {
        //await this.page.goto("https://prepac.logstarerp.com/voucher/voucherrequestadvance/2282")
        await this.page.waitForTimeout(2000);
        await this.page.locator("//span[normalize-space()='Change Customer']//input[@type='checkbox']").click();
        await this.page.locator("(//span[@class='k-button-text'][normalize-space()='Change Customer'])[1]").click();
        await this.page.getByText('Request Invoice Address Change', { exact: true }).waitFor({ state: 'visible', timeout: 60000 });
        await this.page.locator(`//span[contains(text(),'${customer}')]`).click();
        await this.page.locator(`//span[normalize-space()='${changeCustomer} (Operator)']`).click();
        await this.page.locator("//span[normalize-space()='Save']").click();
        await expect.soft(this.page.getByText('Request Invoice Address Change', { exact: true })).not.toBeVisible({ timeout: 60000 });
        await this.page.waitForTimeout(2000);
    }

    // Navigate to invoice details
    async CheckCustomer(expectedCustomer: string) {
        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 60000 });
        await expect.soft(this.page.getByText('Bill Now', { exact: true })).toBeVisible({ timeout: 60000 });

        const customerCells = this.page.locator("//table[contains(@class,'k-grid-table')]//tbody//tr[contains(@class,'k-master-row')]//td[4]");

        const count = await customerCells.count();
        expect.soft(count).toBeGreaterThan(0);

        for (let i = 0; i < count; i++) {
            const actualCustomer = (await customerCells.nth(i).innerText()).trim();
            expect(actualCustomer).toBe(expectedCustomer);
            console.log(`Row ${i + 1}: Customer name matches expected value: ${actualCustomer}`);
        }

    }

    async CaluculateChargesOnAdvanceScreen1() {

        // ======================================================
        // 🔹 PAGE READY
        // ======================================================
        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 30000 })
            .catch(() => { });

        // await expect(
        //     this.page.getByRole('button', { name: /Show with Knocked Off Charges/i })
        // ).toBeVisible({ timeout: 20000 });

        // ======================================================
        // 🔹 ALL TABLE ROWS
        // ======================================================
        const rows = this.page.locator("//table/tbody/tr[contains(@class,'k-table-row')]");
        await rows.first().waitFor({ state: 'visible', timeout: 30000 });

        const rowCount = await rows.count();
        console.log('🔷 Total Rows:', rowCount);

        // ======================================================
        // 🔹 TEMPLATE TRACKING
        // ======================================================
        let templateIndex = 1;
        let templateCalculatedTotal = 0;
        let currentCustomerName = '';

        // ======================================================
        // 🔹 LOOP THROUGH ALL ROWS
        // ======================================================
        for (let i = 0; i < rowCount; i++) {

            const row = rows.nth(i);
            await row.scrollIntoViewIfNeeded();

            const rowText = ((await row.textContent()) || '').trim();

            // ==================================================
            // 🔹 CUSTOMER TEMPLATE HEADER ROW
            // ==================================================
            if (rowText.includes('CustomerTemplate')) {

                // Extract customer name cleanly
                currentCustomerName = rowText
                    .replace('CustomerTemplate:', '')
                    .trim();

                console.log(
                    `\n📘 Template ${templateIndex} | Customer: ${currentCustomerName}`
                );

                // Reset total for this template
                templateCalculatedTotal = 0;
                continue;
            }

            const cells = row.locator('td');
            const cellsCount = await cells.count();
            if (cellsCount < 5) continue;

            // ==================================================
            // 🔹 READ VALUES (UNCHANGED XPATH)
            // ==================================================
            const charge = String((await row.locator('xpath=./td[3]').textContent())?.trim());
            const unit = this.toNumber(await row.locator('xpath=./td[4]').textContent());
            const rate = this.toNumber(await row.locator('xpath=./td[5]').textContent());
            const amount = this.toNumber(await row.locator('xpath=./td[6]').textContent());
            const discountRate = this.toNumber(await row.locator('xpath=./td[7]').textContent());
            const discount = this.toNumber(await row.locator('xpath=./td[8]').textContent());
            const waiver = this.toNumber(await row.locator('xpath=./td[9]').textContent());
            const netAmount = this.toNumber(await row.locator('xpath=./td[10]').textContent());
            const taxRate = this.toNumber(await row.locator('xpath=./td[11]').textContent());
            const tax = this.toNumber(await row.locator('xpath=./td[12]').textContent());
            const total = this.toNumber(await row.locator('xpath=./td[13]').textContent());

            // ==================================================
            // 🔴 TEMPLATE SUBTOTAL ROW (1930 / 4370 etc.)
            // ==================================================
            const isTemplateSubtotalRow =
                unit === 0 &&
                rate === 0 &&
                amount === 0 &&
                netAmount === 0 &&
                total > 0;

            if (isTemplateSubtotalRow) {

                console.log(
                    `✅ Template ${templateIndex} | Customer: ${currentCustomerName} | Total = ${total}`
                );

                expect.soft(templateCalculatedTotal).toBeCloseTo(total, 2);

                templateIndex++;               // move to next template
                templateCalculatedTotal = 0;   // reset accumulator
                continue;
            }

            // ==================================================
            // 🔹 SKIP ZERO / KNOCKED-OFF ROWS
            // ==================================================
            if (unit === 0 && rate === 0 && amount === 0 && total === 0) {
                continue;
            }

            // ==================================================
            // 🔹 ROW-LEVEL VALIDATIONS (BUSINESS LOGIC)
            // ==================================================
            // Support per-unit AND flat charges
            if (rate > 0) {
                const isPerUnit = amount === unit * rate;
                const isFlat = amount === rate;
                expect.soft(isPerUnit || isFlat).toBeTruthy();
            }

            // Robot logic → no waiver subtraction
            const expectedNetAmount = amount - ((amount * discountRate) / 100);
            expect.soft(netAmount).toBeCloseTo(expectedNetAmount, 2);

            expect.soft(tax).toBeCloseTo((netAmount * taxRate) / 100, 2);
            expect.soft(total).toBeCloseTo(netAmount + tax, 2);

            templateCalculatedTotal += total;

            console.log(
                `✔ Template ${templateIndex} | ${currentCustomerName} | Charge=${charge} ` +
                `Amount=${amount} Net=${netAmount} Tax=${tax} Total=${total}`
            );
        }
    }


}
