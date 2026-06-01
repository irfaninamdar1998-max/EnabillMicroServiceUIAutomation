import { expect, Page, request } from "@playwright/test";
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import * as path from 'path';
import { waitForVisibleOrReload } from "./CommonPage";
import { AccountPage } from "../EnabillPages/AccountPage";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


// const siteName = "San Pedro Terminal";
// const invoiceDate = "2026-04-01";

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

        await expect(this.page.locator("//span[contains(text(),'Pending')]")).toBeVisible({ timeout: 30000 });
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

        // const statusLocator = await this.page.locator(`((//tbody[contains(@class,'k-table-tbody')])[2]/tr) [position() =count(//td[normalize-space()='${InvoceNumber}']/ancestor::tr/preceding-sibling::tr) + 1 ] /td[normalize-space()='Approved']`);
        // await waitForVisibleOrReload(this.page, statusLocator);
        // const statusText = await statusLocator.innerText();

        // console.log(`Invoice Status: ${statusText}`);
        // expect(statusText).toBe(approvalStatus);
    }

    //Approved with account period check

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

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 30000 })
            .catch(() => { });

        const rows = this.page.locator("//table/tbody/tr[contains(@class,'k-table-row')]");
        await rows.first().waitFor({ state: 'visible', timeout: 30000 });

        const rowCount = await rows.count();
        console.log('🔷 Total Rows:', rowCount);

        let templateIndex = 1;
        let templateCalculatedTotal = 0;
        let currentCustomerName = '';

        for (let i = 0; i < rowCount; i++) {

            const row = rows.nth(i);
            await row.scrollIntoViewIfNeeded();

            const rowText = ((await row.textContent()) || '').trim();

            // 🔹 Template Header
            if (rowText.includes('CustomerTemplate')) {
                currentCustomerName = rowText.replace('CustomerTemplate:', '').trim();

                console.log(`\n📘 Template ${templateIndex} | Customer: ${currentCustomerName}`);
                templateCalculatedTotal = 0;
                continue;
            }

            const cells = row.locator('td');
            if (await cells.count() < 5) continue;

            // 🔹 Read Values
            const charge = String((await row.locator('xpath=./td[3]').textContent())?.trim());
            const unit = this.toNumber(await row.locator('xpath=./td[4]').textContent());
            const rate = this.toNumber(await row.locator('xpath=./td[5]').textContent());
            const amount = this.toNumber(await row.locator('xpath=./td[6]').textContent());
            const waiver = this.toNumber(await row.locator('xpath=./td[7]').textContent());
            const netAmount = this.toNumber(await row.locator('xpath=./td[8]').textContent());
            const tax = this.toNumber(await row.locator('xpath=./td[9]').textContent());
            const total = this.toNumber(await row.locator('xpath=./td[10]').textContent());

            // 🔴 Template Subtotal Row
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

                templateIndex++;
                templateCalculatedTotal = 0;
                continue;
            }

            // 🔹 Skip Empty Rows
            if (unit === 0 && rate === 0 && amount === 0 && total === 0) {
                continue;
            }

            // ==================================================
            // ✅ CORRECT VALIDATIONS
            // ==================================================

            // ✅ 1. Unit × Rate = Amount
            if (rate > 0) {
                const expectedAmount = unit * rate;
                expect.soft(amount).toBeCloseTo(expectedAmount, 2);
            }

            // ✅ 2. Amount − Waiver = NetAmount
            const expectedNetAmount = amount - waiver;
            expect.soft(netAmount).toBeCloseTo(expectedNetAmount, 2);

            // ✅ 3. NetAmount + Tax = Total
            const expectedTotal = netAmount + tax;
            expect.soft(total).toBeCloseTo(expectedTotal, 2);

            // 🔹 Add to Template Total
            templateCalculatedTotal += total;

            console.log(
                `✔ Template ${templateIndex} | ${currentCustomerName} | Charge=${charge} ` +
                `Amount=${amount} Waiver=${waiver} Net=${netAmount} Tax=${tax} Total=${total}`
            );
        }
    }

    async processAllGeneratedInvoices1(
        sharedFilePath: string,
        approvalStatus: string,
        rejectReason?: string
    ): Promise<{
        invoiceNo: string;
        amount: string;
        customerName: string;
    }[]> {

        const processedInvoices = [];
        const processedInvoiceNos = new Set<string>();

        await expect(
            this.page.locator("//h2[normalize-space()='Manual Invoice Generated Vouchers' or normalize-space()='Generated Vouchers' or normalize-space()='Generate Auto Invoice']")
        ).toBeVisible({ timeout: 60000 });

        const invoiceListUrl = this.page.url();

        for (; ;) {

            await this.page.locator('.custom-loader')
                .waitFor({ state: 'hidden', timeout: 50000 })
                .catch(() => { });

            const rows = this.page.locator("//table//tbody//tr");
            const count = await rows.count();

            if (count === 0) break;

            let rowToProcess = null;
            let voucherText = '';

            // ✅ PICK NEXT UNPROCESSED ROW
            for (let i = 0; i < count; i++) {
                const row = rows.nth(i);
                const text = (await row.locator("td:nth-child(1)").innerText()).trim();

                if (!processedInvoiceNos.has(text)) {
                    rowToProcess = row;
                    voucherText = text;
                    break;
                }
            }

            if (!rowToProcess) {
                console.log("🎉 All invoices processed");
                break;
            }

            console.log(`Processing: ${voucherText}`);

            // 👉 CLICK ROW
            await rowToProcess.locator("td:nth-child(1)").click();
            await this.page.waitForTimeout(1500);

            // ✅ CHECK PENDING
            const pendingLocator = this.page.locator(
                "//span[contains(text(),'Pending')]");

            await pendingLocator.waitFor({
                state: "visible",
                timeout: 110000
            });

            const isPending = await this.page
                .locator("//span[contains(text(),'Pending')]")
                .isVisible()
                .catch(() => false);

            if (isPending) {
                console.log("Pending → Approving");


                await this.invoiceApprovalwithAccountPeriod(
                    approvalStatus,
                    "",
                    voucherText,
                    rejectReason
                );


                await this.page.waitForTimeout(2000);

                // 🔙 BACK
                const backBtn = this.page.locator("//button[contains(.,'Back')]");
                if (await backBtn.isVisible().catch(() => false)) {
                    await backBtn.click();
                } else {
                    await this.page.goto(invoiceListUrl);
                }

                await this.page.waitForSelector("//table//tbody//tr");
            }

            // 🔥 FIND NEXT UNPROCESSED AFTER APPROVAL
            const rowsAfter = this.page.locator("//table//tbody//tr");
            const newCount = await rowsAfter.count();

            let finalInvoiceNo = '';
            let customerName = '';
            let amount = '';
            let finalRow = null;

            for (let i = 0; i < newCount; i++) {
                const row = rowsAfter.nth(i);
                const inv = (await row.locator("td:nth-child(1)").innerText()).trim();

                if (!processedInvoiceNos.has(inv)) {
                    finalInvoiceNo = inv;
                    customerName = (await row.locator("td:nth-child(2)").innerText()).trim();
                    amount = (await row.locator("td:nth-child(5)").innerText()).trim();
                    finalRow = row;
                    break;
                }
            }

            if (!finalInvoiceNo || !finalRow) {
                console.log("⚠️ No new invoice found, stopping");
                break;
            }

            console.log(`Captured -> ${finalInvoiceNo}`);

            // ✅ SAVE TXT
            await this.appendInvoiceToTextFile(
                sharedFilePath,
                finalInvoiceNo,
                customerName,
                amount
            );

            // 👉 OPEN FOR EXCEL
            await finalRow.locator("td:nth-child(1)").click();

            // ✅ WAIT FOR CHARGE TABLE
            // await this.page.waitForSelector("//div[contains(text(),'Voucher Charge Details')]");
            // await this.page.waitForSelector("//table//tbody//tr");
            // await this.page.waitForTimeout(1000);

            // ✅ EXTRACT EXCEL
            await this.extractVoucherChargeDetailsToExcel(finalInvoiceNo);

            // 🔙 BACK
            const backBtn2 = this.page.locator("//button[contains(.,'Back')]");
            if (await backBtn2.isVisible().catch(() => false)) {
                await backBtn2.click();
            } else {
                await this.page.goto(invoiceListUrl);
            }

            await this.page.waitForSelector("//table//tbody//tr");

            // ✅ MARK BOTH
            processedInvoiceNos.add(voucherText);
            processedInvoiceNos.add(finalInvoiceNo);

            processedInvoices.push({
                invoiceNo: finalInvoiceNo,
                amount,
                customerName
            });
        }

        console.log("🎉 Completed successfully");

        return processedInvoices;
    }

    ////// 🔹 HELPER: Append to text file

    async appendInvoiceToTextFile(
        filePath: string,
        invoiceNo: string,
        customer: string,
        amount: string
    ) {

        const block =
            `InvoiceNo=${invoiceNo} 
             Customer=${customer}
            Amount=${amount} `;

        fs.appendFileSync(filePath, block, 'utf8');
    }

    // ❌ Step 2: If CLOSED → validate UI error + STOP
    async invoiceApprovalwithAccountPeriod(
        approvalStatus: string,
        expectedAmount: string,
        InvoceNumber: string,
        rejectReason?: string
    ) {

        const Account = new AccountPage(this.page);

        const status = await Account.validateAccountPeriodFromAPI(
            loginTestData.SiteSelection,
            loginTestData.invoiceDate
        );

        console.log("Account Period Status:", status);

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 70000 })
            .catch(() => { });

        const approvalAmount = (
            await this.page.locator("//kendo-formfield[.//span[normalize-space()='Net Amount']]//input").inputValue()
        ).trim();

        console.log(`Approval Amount: ${approvalAmount}`);

        // ==========================================
        // ❌ CLOSED → Validate + STOP execution
        // ==========================================
        if (status === "CLOSED") {

            await expect(this.page.locator("//span[contains(text(),'Pending')]"))
                .toBeVisible({ timeout: 30000 });

            await this.page.locator("//span[contains(text(),'Pending')]").click();

            await this.page.locator(`//span[normalize-space()='${approvalStatus}']`).click();

            if (approvalStatus.toLowerCase() === 'rejected') {

                if (!rejectReason) {
                    throw new Error('❌ Reject reason is mandatory when status is Rejected');
                }

                await this.page.locator("//kendo-dropdownlist[@formcontrolname='ReasonID']//span[text()='Select']").click();
                await this.page.locator("//span[normalize-space()='Reason 1']").click();

                await this.page.locator("//kendo-textarea[@formcontrolname='Remarks']/textarea")
                    .fill(rejectReason);

                console.log(`🚫 Rejected with reason: ${rejectReason}`);
            }

            await this.page.locator("//kendo-button[@role='button'][2]").click();

            await expect(this.page.locator("//div[contains(text(),'No open accounting period available')]"))
                .toBeVisible({ timeout: 30000 });

            console.log("❌ Account Period Closed → Validation shown");

            // ✅ Close browser
            await this.page.context().browser()?.close();

            // ✅ STOP further execution
            return;
        }

        // ==========================================
        // ✅ OPEN → Continue normal flow
        // ==========================================
        console.log("✅ Account Period OPEN → Continue process");

        await expect(this.page.locator("//span[contains(text(),'Pending')]"))
            .toBeVisible({ timeout: 30000 });

        await this.page.locator("//span[contains(text(),'Pending')]").click();

        await this.page.locator(`//span[normalize-space()='${approvalStatus}']`).click();

        // 👉 If rejected
        if (approvalStatus.toLowerCase() === 'rejected') {

            if (!rejectReason) {
                throw new Error('❌ Reject reason is mandatory when status is Rejected');
            }

            await this.page.locator("//kendo-dropdownlist[@formcontrolname='ReasonID']//span[text()='Select']").click();
            await this.page.locator("//span[normalize-space()='Reason 1']").click();

            await this.page.locator("//kendo-textarea[@formcontrolname='Remarks']/textarea")
                .fill(rejectReason);
        }

        await this.page.locator("//kendo-button[@role='button'][2]").click();

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 70000 })
            .catch(() => { });

        console.log("✅ Approval completed successfully (OPEN period)");
    }
}
