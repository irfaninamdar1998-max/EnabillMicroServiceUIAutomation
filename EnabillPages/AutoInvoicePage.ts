import { expect, Page, test, TestInfo } from "@playwright/test";
import { count } from "console";
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import * as path from 'path';
import { waitForVisibleOrReload } from "./CommonPage";
import { InvoiceContext } from "./InvoiceCreationPage";
import { NavigationPage } from "./NavigationPage";
import { AccountPage } from "./AccountPage";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));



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
    async selectprocessibleventForAutoInvoice(eventName: string) {
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='EventID']//span[text()='Select']").click();
        await this.page.locator(`//span[text()='${eventName}']`).click();
    }

    async saveAutoInvoiceCreation() {
        await this.page.locator("//span[normalize-space()='Queue']").click();
        // await this.page.waitForTimeout(5000)
        await this.page.waitForSelector(
            "//h2[   normalize-space()='Manual Invoice Generated Vouchers'   or normalize-space()='Generated Vouchers'   or normalize-space()='Generate Auto Invoice' ]",
            { timeout: 6000000 }
        );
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
    async invoiceApprovalauto(approvalStatus: string, expectedAmount: string, InvoceNumber: string, rejectReason?: string) {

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


    async processAllGeneratedInvoicesauto1(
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
            const isPending = await this.page
                .locator("//span[contains(text(),'Pending')]")
                .isVisible()
                .catch(() => false);

            if (isPending) {
                console.log("Pending → Approving");

                await this.invoiceApprovalauto(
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
            await this.extractAndSaveInvoiceDataAutoInvice(finalInvoiceNo);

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




    /////////////////////////////////////////////NewCode///////////////////////////////////

    async processGeneratedAutoInvoice111(
        sharedFilePath: string,
        approvalStatus: string,
        rejectReason?: string
    ): Promise<{
        invoiceNo: string;
        amount: string;
        customerName: string;
    }[]> {

        const results = [];
        const processedInvoiceNos = new Set<string>();

        await expect(
            this.page.locator("//h2[normalize-space()='Manual Invoice Generated Vouchers' or normalize-space()='Generated Vouchers' or normalize-space()='Generate Auto Invoice']")
        ).toBeVisible({ timeout: 60000 });

        for (; ;) {

            // ⏳ Wait for loader to hide
            await this.page.locator('.custom-loader')
                .waitFor({ state: 'hidden', timeout: 50000 })
                .catch(() => { });

            // ⏳ Wait for table rows to be visible
            const rows = this.page.locator("//table//tbody//tr");
            await rows.first().waitFor({ state: 'visible', timeout: 30000 }).catch(err => {
                console.error("❌ Table rows not visible");
                throw err;
            });

            const count = await rows.count();

            if (count === 0) {
                console.log("✅ All invoices processed");
                break;
            }

            let draftRow = null;
            let draftInvoiceNo = "";

            // 🔹 STEP 1: Pick Draft Invoice
            for (let i = 0; i < count; i++) {
                try {
                    const row = rows.nth(i);
                    // 🔧 Extract invoice number from <b> tag
                    const inv = this.normalizeInvoice(
                        await row.locator("td:nth-child(1)").locator("b").innerText()
                    ).trim();

                    if (!processedInvoiceNos.has(inv)) {
                        draftRow = row;
                        draftInvoiceNo = inv;
                        break;
                    }
                } catch (err) {
                    console.error(`Error reading row ${i}:`, err.message);
                }
            }

            if (!draftRow) {
                break;
            }

            console.log(`📋 Draft Invoice: ${draftInvoiceNo}`);

            // 👉 Click Draft - WITH VALIDATION
            try {
                const draftElement = draftRow.locator("//b[contains(text(),'DRAFT')]");
                await draftElement.waitFor({ state: 'visible', timeout: 10000 });
                await draftElement.click();
            } catch (err) {
                console.error(`Failed to click DRAFT for ${draftInvoiceNo}`);
                throw err;
            }

            await this.page.waitForTimeout(1500);

            // 👉 Approve Draft
            // try {
            //     await this.invoiceApprovalauto("Approved", "", draftInvoiceNo);
            // } catch (err) {
            //     console.error(`Approval failed for ${draftInvoiceNo}`);
            //     throw err;
            // }

            await this.invoiceApprovalwithAccountPeriod(
                approvalStatus,
                "",
                rejectReason
            );

            await this.page.waitForTimeout(2000);

            // 🔙 BACK USING YOUR NAVIGATION
            const navigation = new NavigationPage(this.page);
            await navigation.SearchNavigationPage("Auto Invoice");

            //Navigate again to Auto Invoice page to refresh the list
            await this.page.locator("//a[normalize-space()='Auto Invoice']").click();
            await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
            await expect(this.page.locator("//h2[normalize-space()='Auto Invoice Requests Workflow']")).toBeVisible();

            //select the first record to get actual invoice number as the list will be refreshed after approval and the approved invoice
            await this.page.waitForTimeout(1500);
            await this.page.waitForLoadState('networkidle');
            await this.page.locator("(//kendo-button[@role='button'])[1]").click();
            await this.page.waitForTimeout(2000);

            // ⏳ Wait for table to refresh
            const rowsAfter = this.page.locator("//table//tbody//tr");
            await rowsAfter.first().waitFor({ state: 'visible', timeout: 30000 }).catch(err => {
                console.error("❌ Table not refreshed");
                throw err;
            });

            // 🔹 STEP 2: Find ACTUAL invoice
            const newCount = await rowsAfter.count();

            let actualInvoiceNo = "";
            let customerName = "";
            let amount = "";
            let actualRow = null;

            for (let i = 0; i < newCount; i++) {
                try {
                    const row = rowsAfter.nth(i);
                    // 🔧 Extract invoice number from <b> tag
                    const inv = this.normalizeInvoice(
                        await row.locator("td:nth-child(1)").locator("b").innerText()
                    ).trim();
                    const customer = (await row.locator("td:nth-child(2)").innerText()).trim();
                    const amt = (await row.locator("td:nth-child(5)").innerText()).trim();

                    const isProcessed = processedInvoiceNos.has(inv);
                    const isDraft = inv === draftInvoiceNo;

                    if (!isProcessed && !isDraft) {
                        actualInvoiceNo = inv;
                        customerName = customer;
                        amount = amt;
                        actualRow = row;
                        break;
                    }
                } catch (err) {
                    console.error(`Error reading row ${i}:`, err.message);
                }
            }

            if (!actualInvoiceNo || !actualRow) {
                console.log("⚠️ No actual invoice found");
                processedInvoiceNos.add(draftInvoiceNo);
                continue;
            }

            console.log(`📌 Actual Invoice: ${actualInvoiceNo}, Customer: ${customerName}, Amount: ${amount}`);

            // 👉 Click Actual Invoice
            try {
                await actualRow.locator("td:nth-child(1)").click();
                await this.page.waitForTimeout(1500);
            } catch (err) {
                console.error(`Failed to click invoice ${actualInvoiceNo}`);
                throw err;
            }

            // 🔹 STEP 3: Extract charges → Excel (file name = invoice no)
            try {
                await this.extractVoucherChargeDetailsToExcelAutoInvoice(actualInvoiceNo);
            } catch (err) {
                console.error(`Excel extraction failed for ${actualInvoiceNo}`);
                throw err;
            }

            // // 🔹 STEP 4: Save to shared TXT file
            // try {
            //     const dataBlock = `
            //     Invoice No: ${actualInvoiceNo}
            //     Customer Name: ${customerName}
            //     Amount: ${amount}
            //     -----------------------------`;

            //     fs.appendFileSync(sharedFilePath, dataBlock + '\n\n', 'utf8');
            // } catch (err) {
            //     console.error(`File write failed for ${actualInvoiceNo}`);
            //     throw err;
            // }
            // ✅ SAVE TXT
            await this.appendInvoiceToTextFile(
                sharedFilePath,
                actualInvoiceNo,
                customerName,
                amount
            );
            // 🔙 BACK again
            await navigation.SearchNavigationPage("Auto Invoice");
            await this.page.locator("//a[normalize-space()='Auto Invoice']").click();
            await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });

            await expect(this.page.locator("//h2[normalize-space()='Auto Invoice Requests Workflow']")).toBeVisible();
            await this.page.locator("(//kendo-button[@role='button'])[1]").click();
            await this.page.waitForTimeout(1500);

            // 🔹 STEP 5: Mark processed
            processedInvoiceNos.add(draftInvoiceNo);
            processedInvoiceNos.add(actualInvoiceNo);

            // 🔹 STEP 6: Store result
            results.push({
                invoiceNo: actualInvoiceNo,
                amount,
                customerName
            });
        }

        console.log(`✅ Processed ${results.length} invoices`);
        return results;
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
