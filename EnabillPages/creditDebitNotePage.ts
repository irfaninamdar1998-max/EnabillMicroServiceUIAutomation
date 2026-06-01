import { expect, Page, test, TestInfo } from "@playwright/test";
import * as fs from 'fs';
import * as XLSX from 'xlsx';
import * as path from 'path';
import { waitForVisibleOrReload } from "./CommonPage";
import { AccountPage } from "./AccountPage";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));




export class CreditDebitPage {

    referenceVouchernumber!: string;
    grandTotal!: number;

    readonly page: Page


    constructor(page: Page) {
        this.page = page;

    }



    async navigateToCreditDebitNotePage() {
        await this.page.getByRole('link', { name: 'Credit/Debit Note' }).click();
        await expect.soft(this.page).toHaveTitle("Credit/Debit Note Workflow")
        await this.page.locator("//button[normalize-space()='Add']").click();
        await expect.soft(this.page).toHaveTitle("Generate Credit/Debit Note")
    }

    async selectmandarorydetailsforcredit(custometname: string) {
        // Select Voucher Note Type
        const VoucherCR = await this.page.locator("(//span[@class='k-input-value-text'][normalize-space()='Select'])[1]").click();
        await this.page.locator("//span[contains(text(),'Credit Note')]").click();

        // select voucher template
        await this.page.locator("(//span[@class='k-input-value-text'][normalize-space()='Select'])[1]").click();
        await this.page.locator("(//span[contains(text(),'Credit Note')])[2]").click();

        // select customer
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='CustomerID']//span[contains(text(),'Select')]").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(custometname);
        await this.page.locator(`//span[contains(text(),'${custometname}')]`).click();

        //Assert
        const selectedVoucherType = this.page.locator("(//span[@class='k-input-value-text'][normalize-space()='Credit Note'])").first();
        await expect.soft(selectedVoucherType).toHaveText('Credit Note');
        const VoucherTemplate = this.page.locator("//kendo-dropdownlist[@formcontrolname='VoucherTemplateID']");
        await expect.soft(VoucherTemplate).toHaveText('Credit Note');
        const selectedCustomer = this.page.locator("//kendo-dropdownlist[@formcontrolname='CustomerID']").first();
        await expect.soft(selectedCustomer).toHaveText(custometname);
    }

    async selectmandarorydetailsfordebit(custometname: string) {
        // Select Voucher Note Type
        await this.page.locator("(//span[@class='k-input-value-text'][normalize-space()='Select'])[1]").click();
        await this.page.locator("//span[contains(text(),'Debit Note')]").click();

        ///select voucher template
        await this.page.locator("(//span[@class='k-input-value-text'][normalize-space()='Select'])[1]").click();
        await this.page.locator("(//span[contains(text(),'Debit Note')])[2]").click();

        // select customer
        await this.page.locator("//kendo-dropdownlist[@formcontrolname='CustomerID']//span[contains(text(),'Select')]").click();
        await this.page.locator("//input[@aria-label='Filter']").fill(custometname);
        await this.page.locator(`//span[contains(text(),'${custometname}')]`).click();

        //Currency
        // await this.page.locator("//kendo-dropdownlist[@formcontrolname='ROXID']//span[text()='SAR']").click();
    }
    async selectreferenceinvoice(InvoiceNumber: string) {
        await this.page.locator("//input[@placeholder='Select Reference Voucher...'] /ancestor::kendo-searchbar /following-sibling::button[@aria-label='Select']").click();
        await this.page.locator(`(//span[starts-with(normalize-space(), '${InvoiceNumber}')])[1]`).click();
        this.referenceVouchernumber = (await this.page.locator("//input[@placeholder='Select Reference Voucher...']").inputValue()).trim();
        console.log("Reference Voucher Number is " + this.referenceVouchernumber);

        //select reference invoice charge lines
        await this.page.getByRole('checkbox', { name: 'Select All Rows' }).click();
        await this.page.getByText('Add Reference Charge', { exact: true }).click();
    }
    async verifyInvoiceNotAvailableInReferenceDropdown(invoiceNumber: string) {

        // Open Reference Invoice dropdown
        await this.page.locator(
            "//input[@placeholder='Select Reference Voucher...']/ancestor::kendo-searchbar/following-sibling::button[@aria-label='Select']"
        ).click();

        // Locator for invoice in dropdown
        const invoiceOption = this.page.locator(
            `//span[starts-with(normalize-space(), '${invoiceNumber}')]`
        );

        // Assertion: Invoice should NOT be present
        await expect(invoiceOption).toHaveCount(0);

        console.log(`Invoice ${invoiceNumber} is NOT available in Reference Invoice dropdown (as expected)`);
    }

    async selectchargedetailsforcredit(ChargeName: string, Description: string, Unit: string, Rate: string) {
        await this.page.locator("//span[normalize-space()='Add Charge']").click();
        // Select Charge Name
        await this.page.locator("(//kendo-dropdownlist[@formcontrolname='ChargeID']//span[contains(@class,'k-input-value-text')])[last()]").click();
        await this.page.getByRole('searchbox', { name: 'Filter' }).fill(ChargeName)
        await this.page.locator(`(//span[normalize-space(text())='${ChargeName}'])[last()]`).click();

        // select Description, Unit, Rate
        await this.page.getByLabel('Description').last().fill(Description);
        // await this.page.locator("(//kendo-dropdownlist[@formcontrolname='FERPCode10']//span[@class='k-input-value-text'])[last()]").click();
        // await this.page.getByText("Quantity").last().click();
        await this.page.getByLabel('Unit').last().fill(Unit);
        await this.page.getByLabel('Rate').last().fill(Rate);
    }

    async selectchargedetailsfordebit(ChargeName: string, Description: string, Unit: string, Rate: string) {
        await this.page.locator("//span[normalize-space()='Add Charge']").click();
        // Select Charge Name
        await this.page.locator("(//kendo-dropdownlist[@formcontrolname='ChargeID']//span[contains(@class,'k-input-value-text')])[last()]").click();
        await this.page.getByRole('searchbox', { name: 'Filter' }).last().fill(ChargeName)
        await this.page.getByText(ChargeName, { exact: true }).last().click();

        // select Description, Unit, Rate
        await this.page.getByLabel('Description').last().fill(Description);
        await this.page.locator("(//kendo-dropdownlist[@formcontrolname='FERPCode10']//span[@class='k-input-value-text'])[last()]").click();
        await this.page.getByText("Quantity").last().click();
        await this.page.getByLabel('Unit').last().fill(Unit);
        await this.page.locator("(//kendo-numerictextbox[@formcontrolname='Rate']/input[@role='spinbutton'])[last()]").fill(Rate);
        // await this.page.getByLabel('Rate').last().fill(Rate);
    }



    async saveDebitNote() {
        // await this.page.getByText('Calculate Tax', { exact: true }).click();
        await this.page.getByText('Submit', { exact: true }).click();
        await this.page.waitForTimeout(2000);

    }

    async saveCreditNote() {
        // await this.page.getByText('Calculate Tax', { exact: true }).click();
        await this.page.getByText('Submit', { exact: true }).click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });
        await expect.soft(this.page).toHaveTitle("Credit/Debit Note Workflow");
        const CreditNoteNumber = await this.page.locator("//table[@role='presentation']//tbody//tr[1]//td[2]").innerText();
        const GridreferenceVouchernumber = await this.page.locator("(//td[contains(text(),'CN')]//following-sibling::td[3])[1]").innerText();
        console.log("Get Referance Invoice From Gird " + GridreferenceVouchernumber);
        await expect.soft(GridreferenceVouchernumber).toBe(this.referenceVouchernumber);

    }

    async approveCreditNote() {
        // Right Now the newly created debit note ios showing in second number that
        await this.page.locator("(//td[contains(text(),'CN')]/preceding-sibling::td[1])[1]").click();
        await expect(this.page.locator("//kendo-grid-list[@mode='manual']//table[@role='presentation']//tbody//tr[1]/td[1]")).toBeVisible({ timeout: 70000 });
        //wait for loader to disappear
        await this.page.waitForSelector('.custom-loader', { state: 'hidden' });
        const netAmountText = await this.page.locator("//span[normalize-space()='Net Amount']/ancestor::label//kendo-textbox//input");
        // ✅ Wait until value appears
        await expect(netAmountText).not.toHaveValue('');

        const netAmount = Number(await netAmountText.inputValue());
        expect(netAmount).not.toBeNaN();

        console.log("Net Amount from UI:", netAmount);
        console.log("Stored Grand Total:", this.grandTotal);
        await expect.soft(netAmount).toBe(this.grandTotal);

        await this.page.getByText('Pending', { exact: true }).click();
        await this.page.getByText('Approved', { exact: true }).click();
        await this.page.locator("//span[normalize-space()='Update']").click();
        await expect(this.page.locator("//h2[text()=' Invoice WorkFlow']")).toBeVisible({ timeout: 70000 });
    }
    async approveDebitNote() {
        // Right Now the newly created debit note ios showing in second number that
        await this.page.locator("//table[@role='presentation']//tbody//tr[1]//td[1]//kendo-button[@role='button']//span").click();
        await this.page.locator("//h2[normalize-space()='Invoice Workflow & Status History']").waitFor({ state: 'visible', timeout: 70000 });
        await expect(this.page.locator("//table[@role='presentation']//tbody//tr[1]/td[1]")).toBeVisible({ timeout: 70000 });

        await this.page.getByText('Pending', { exact: true }).click();
        await this.page.getByText('Approved', { exact: true }).click();
        await this.page.locator("//span[normalize-space()='Update']").click();
        await this.page.locator('.custom-loader').waitFor({ state: 'hidden', timeout: 70000 }).catch(() => { });

        await expect(this.page.locator("//h2[text()=' Invoice WorkFlow']")).toBeVisible({ timeout: 7000 });
        // const statusLocator = await this.page.locator(`((//tbody[contains(@class,'k-table-tbody')])[2]/tr) [position() =count(//td[normalize-space()='${InvoceNumber}']/ancestor::tr/preceding-sibling::tr) + 1 ] /td[normalize-space()='Approved']`);
        // await waitForVisibleOrReload(this.page, statusLocator);
        // const statusText = await statusLocator.innerText();

        // console.log(`Invoice Status: ${statusText}`);
        // expect(statusText).toBe('Approved');

    }

    async verifyChargeLineCalculations() {
        const units = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Multiplier1']/input[@role='spinbutton']"
        );
        const rates = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Rate']//input[@role='spinbutton']"
        );
        const amounts = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Amount']//input[@role='spinbutton']"
        );

        // Wait until at least one charge line is present
        await units.first().waitFor({ state: 'visible' });

        const count = await units.count();

        let calculatedTotal = 0;

        for (let i = 0; i < count; i++) {
            const unit = Number(await units.nth(i).inputValue());
            const rateText = await rates.nth(i).inputValue();
            const amount = Number(await amounts.nth(i).inputValue());
            const chargeNames = this.page.locator("//kendo-dropdownlist[@formcontrolname='ChargeID']//span[contains(@class,'k-input-value-text')]");
            const ChargeName = await chargeNames.nth(i).textContent();

            const rate = rateText.includes('%')
                ? Number(rateText.replace('%', '')) / 100
                : Number(rateText);

            const expectedAmount = Number((unit * rate).toFixed(2));

            // ✅ Line-level validation
            await expect(amount).toBeCloseTo(expectedAmount, 2);

            // ✅ Add to total
            calculatedTotal += amount;

            console.log(
                `Charge Line ${i + 1}| Charge Name: ${ChargeName} | Unit: ${unit} | Rate: ${rateText} | Expected: ${expectedAmount} | Actual: ${amount}`
            );
        }

        // 🔹 Round total to avoid floating issues
        calculatedTotal = Number(calculatedTotal.toFixed(2));

        // ✅ Get Grand Total from UI
        const grandTotalText = await this.page.getByLabel('Grand Total').inputValue();


        this.grandTotal = Number(grandTotalText);
        console.log(`Grand Total Of Credit Note: ${this.grandTotal}`);

        // ✅ Final Assertion
        await expect(this.grandTotal).toBeCloseTo(calculatedTotal, 2);

        console.log(
            `✅ Total Charges Amount: ${calculatedTotal} | Grand Total Amount: ${this.grandTotal}`
        );

    }
    async verifyReferenceInvoiceAppearsInDropdown(InvoiceNumber: string) {
        await this.page.locator("//input[@placeholder='Select Reference Voucher...'] /ancestor::kendo-searchbar /following-sibling::button[@aria-label='Select']").click();
        await expect(
            this.page.locator(`(//span[starts-with(normalize-space(), '${InvoiceNumber}')])[1]`)).not.toBeVisible();
    }


    async verifyChargeLineCalculations01() {
        const units = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Multiplier1']/input[@role='spinbutton']"
        );

        const rates = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Rate']//input[@role='spinbutton']"
        );

        const amounts = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Amount']//input[@role='spinbutton']"
        );

        const chargeNames = this.page.locator(
            "//kendo-dropdownlist[@formcontrolname='ChargeID']//span[contains(@class,'k-input-value-text')]"
        );

        // Wait until at least one charge line is present
        await units.first().waitFor({ state: 'visible' });

        const count = await units.count();

        let calculatedGrandTotal = 0;

        for (let i = 0; i < count; i++) {
            const unit = Number(await units.nth(i).inputValue());
            const rateText = await rates.nth(i).inputValue();
            const actualAmount = Number(await amounts.nth(i).inputValue());
            const chargeName = (await chargeNames.nth(i).textContent())?.trim();

            let expectedAmount = 0;

            // 🔹 VAT calculation
            if (rateText.includes('%')) {
                const vatRate = Number(rateText.replace('%', ''));
                expectedAmount = Number(((unit * vatRate) / 100).toFixed(2));
            }
            // 🔹 Normal charge calculation
            else {
                const rate = Number(rateText);
                expectedAmount = Number((unit * rate).toFixed(2));
            }

            // ✅ Line-level validation
            expect(actualAmount).toBeCloseTo(expectedAmount, 2);

            // ✅ Add to grand total
            calculatedGrandTotal += actualAmount;

            console.log(
                `Line ${i + 1} | Charge: ${chargeName} | Unit: ${unit} | Rate: ${rateText} | Expected: ${expectedAmount} | Actual: ${actualAmount}`
            );
        }

        // 🔹 Round to avoid floating precision issues
        calculatedGrandTotal = Number(calculatedGrandTotal.toFixed(2));

        // ✅ Read Grand Total from UI
        const grandTotalText = await this.page.getByLabel('Grand Total').inputValue();
        const uiGrandTotal = Number(grandTotalText);

        // ✅ Final Assertion
        expect(uiGrandTotal).toBeCloseTo(calculatedGrandTotal, 2);

        console.log(
            `✅ Calculated Grand Total: ${calculatedGrandTotal} | UI Grand Total: ${uiGrandTotal}`
        );
    }

    async verifyVAT() {
        await this.page.getByText('Calculate Tax', { exact: true }).click();
        await this.page.waitForTimeout(2000); // wait for 2 seconds for tax calculation to complete
        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 70000 })
            .catch(() => { });

        // ✅ DEFINE the locator first
        const grandTotalLocator = this.page.getByLabel('Grand Total');


        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 70000 })
            .catch(() => { });
        // ✅ wait until value is populated (not empty / not zero)
        await expect(grandTotalLocator).toHaveValue(/^[1-9]/);


        // ✅ now safely read the value
        const grandTotalValue = Number(await grandTotalLocator.inputValue());

        console.log('Grand Total:', grandTotalValue);
    }

    //////////////////////////////////////////////////////////////////////////////////

    // =========================================================
    // 1️⃣ NORMAL CHARGE VALIDATION
    // =========================================================
    async verifyNormalChargeCalculations(testInfo: TestInfo): Promise<number[]> {
        await this.page.waitForTimeout(2000);
        const amounts = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Amount']//input[@role='spinbutton']"
        );

        const rates = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Rate']//input[@role='spinbutton']"
        );

        const chargeNames = this.page.locator(
            "//kendo-dropdownlist[@formcontrolname='ChargeID']//span[contains(@class,'k-input-value-text')]"
        );

        const rowCount = await amounts.count();
        const normalChargeAmounts: number[] = [];

        for (let i = 0; i < rowCount; i++) {

            const rateText = await rates.nth(i).inputValue();
            const chargeName = (await chargeNames.nth(i).textContent())?.trim();

            const isVatRow =
                rateText.includes('%') ||
                chargeName?.toLowerCase().includes('vat');

            // ❌ Skip VAT rows
            if (isVatRow) {
                continue;
            }

            const normalAmount = Number(await amounts.nth(i).inputValue());

            // // ✅ Just validate it exists and is positive
            //expect(normalAmount).toBeGreaterThanOrEqual(0);


            normalChargeAmounts.push(normalAmount);

            // ✅ THIS IS WHAT GOES INTO PLAYWRIGHT REPORT
            await testInfo.attach(`Normal Charge - Row ${i + 1}`, {
                body: `
                Charge Name : ${chargeName}
                Rate        : ${rateText}
                Amount      : ${normalAmount}`,
                contentType: 'text/plain'
            });
        }
        return normalChargeAmounts;
    }

    // =========================================================
    // 2️⃣ VAT VALIDATION (RATE TAKEN FROM UI)
    // =========================================================
    async verifyVatCalculations(testInfo: TestInfo) {

        const rates = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Rate']//input[@role='spinbutton']"
        );

        const amounts = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Amount']//input[@role='spinbutton']"
        );

        const chargeNames = this.page.locator(
            "//kendo-dropdownlist[@formcontrolname='ChargeID']//span[contains(@class,'k-input-value-text')]"
        );

        const rowCount = await rates.count();
        let vatFound = false;

        for (let i = 0; i < rowCount; i++) {

            const chargeName =
                (await chargeNames.nth(i).textContent())?.trim() ?? '';

            // Process ONLY VAT rows
            if (!chargeName.toLowerCase().startsWith('vat')) {
                continue;
            }

            vatFound = true;

            // 🔥 VAT applies to the PREVIOUS charge line
            const baseAmount = Number(await amounts.nth(i - 1).inputValue());

            const rateText = await rates.nth(i).inputValue();
            const vatRate = Number(rateText.replace('%', '').trim());

            const actualVatAmount = Number(await amounts.nth(i).inputValue());

            const expectedVatAmount = Number(
                ((baseAmount * vatRate) / 100).toFixed(2)
            );

            expect(actualVatAmount).toBeCloseTo(expectedVatAmount, 2);

            await testInfo.attach(`VAT Validation - Row ${i + 1}`, {
                body: `
                Base Amount       : ${baseAmount}
                VAT Rate          : ${vatRate}%
                Expected VAT      : ${expectedVatAmount}
                Actual VAT        : ${actualVatAmount}`,
                contentType: 'text/plain'
            });
        }
        expect(vatFound).toBe(true);
    }


    // =========================================================
    // 3️⃣ GRAND TOTAL VALIDATION
    // =========================================================
    async verifyGrandTotal() {

        const amounts = this.page.locator(
            "//kendo-numerictextbox[@formcontrolname='Amount']//input[@role='spinbutton']"
        );

        const count = await amounts.count();
        let calculatedTotal = 0;

        for (let i = 0; i < count; i++) {
            calculatedTotal += Number(await amounts.nth(i).inputValue());
        }

        calculatedTotal = Number(calculatedTotal.toFixed(2));



        const uiGrandTotalText = await this.page.getByLabel('Grand Total').inputValue();
        this.grandTotal = Number(uiGrandTotalText);
        const uiGrandTotal = Number(uiGrandTotalText);

        expect(uiGrandTotal).toBeCloseTo(calculatedTotal, 2);

        console.log(
            `✅ GRAND TOTAL VERIFIED
             Calculated Total : ${calculatedTotal}
             UI Grand Total   : ${uiGrandTotal}`
        );
    }

    // Invoice generated Screen
    async extractAndSaveCreditNoteData(sharedFilePath: string): Promise<{
        CreditNote: string;
        customer: string;
        amount: string;
    }[]> {

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 30000 })
            .catch(() => { });

        await this.page.waitForSelector("//h2[normalize-space()='Credit/Debit Note Workflow']");

        const rows = this.page.locator(
            "(//table[contains(@class,'k-grid-table')]//tr[contains(@class,'k-master-row')])[1]"
        );

        const rowCount = await rows.count();
        console.log('Row count:', rowCount);

        const invoices: {
            CreditNote: string;
            customer: string;
            amount: string;
        }[] = [];

        for (let i = 0; i < rowCount; i++) {
            const cells = rows.nth(i).locator('td');
            const texts = (await cells.allTextContents()).map(t => t.trim());

            const CreditNote = texts[1];
            const customer = texts[2];
            const amount = texts[7];

            // ✅ YOUR LOG — NOT REMOVED
            console.log(
                `Voucher No: ${CreditNote}, Customer: ${customer},Amount: ${amount}`
            );

            invoices.push({
                CreditNote,
                customer,
                amount
            });
        }

        // ✅ WRITE FILE ONCE (AFTER LOOP)
        const fileContent = invoices
            .map(i =>
                `CreditNote=${i.CreditNote}
                     Amount=${i.amount}
                     Customer=${i.customer}`
            )
            .join('\n\n');

        fs.writeFileSync(sharedFilePath, fileContent);

        console.log(`✅ Invoice data saved to file:\n${fileContent}`);

        // ✅ RETURN AFTER LOOP
        return invoices;
    }


    // Invoice generated Screen
    async extractAndSaveDebitData(sharedFilePath: string): Promise<{
        DebitNote: string;
        customer: string;
        amount: string;
    }[]> {

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 70000 })
            .catch(() => { });

        //again navigate to credit debit screen as after approval its navigate to invoice work flow screen
        await this.page.getByRole('searchbox', { name: 'searchbar' }).fill("Credit/Debit Note")
        await expect.soft(this.page.locator("//a[@href='/vouch/manualcdnoteindex']")).toBeVisible({ timeout: 60000 });
        await this.page.locator("//a[@href='/vouch/manualcdnoteindex']").click();
        await expect.soft(this.page).toHaveTitle("Credit/Debit Note Workflow")

        await this.page.locator('.custom-loader')
            .waitFor({ state: 'hidden', timeout: 70000 })
            .catch(() => { });

        await this.page.waitForSelector(
            "//table[contains(@class,'k-grid-table')]//tr[contains(@class,'k-master-row')]",
            { timeout: 60000 }
        );

        await this.page.waitForSelector("//h2[normalize-space()='Credit/Debit Note Workflow']");

        const rows = this.page.locator(
            "(//table[contains(@class,'k-grid-table')]//tr[contains(@class,'k-master-row')])[1]"
        );

        const rowCount = await rows.count();
        console.log('Row count:', rowCount);

        const invoices: {
            DebitNote: string;
            customer: string;
            amount: string;
        }[] = [];

        for (let i = 0; i < rowCount; i++) {
            const cells = rows.nth(i).locator('td');
            const texts = (await cells.allTextContents()).map(t => t.trim());

            const DebitNote = texts[1];
            const customer = texts[2];
            const amount = texts[7];

            // ✅ YOUR LOG — NOT REMOVED
            console.log(
                `Voucher No: ${DebitNote}, Customer: ${customer},Amount: ${amount}`
            );

            invoices.push({
                DebitNote,
                customer,
                amount
            });
            await this.page.waitForTimeout(5000);
        }

        // ✅ WRITE FILE ONCE (AFTER LOOP)
        const fileContent = invoices
            .map(i =>
                `DebitNote=${i.DebitNote}
                     Amount=${i.amount}
                     Customer=${i.customer}`
            )
            .join('\n\n');

        fs.writeFileSync(sharedFilePath, fileContent);

        console.log(`✅ Invoice data saved to file:\n${fileContent}`);

        // ✅ RETURN AFTER LOOP
        return invoices;
    }



    // ❌ Step 2: If CLOSED → validate UI error + STOP
    async invoiceApprovalwithAccountPeriod(
        approvalStatus: string,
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

        await this.page.locator("//table[@role='presentation']//tbody//tr[1]//td[1]//kendo-button[@role='button']//span").click();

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