import test from "@playwright/test";
import { loginpage } from "../EnabillPages/loginpage";
import { CreditDebitPage } from "../EnabillPages/creditDebitNotePage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { readAllSharedInvoices } from "../utils/readSharedInvoiceData";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Create full credit note using manually generated invoice reference', async ({ page }, testInfo) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const CNDN = new CreditDebitPage(page)
    const invoiceData = readAllSharedInvoices('Manual_shared_invoice_data.txt');

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');
    await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Credit/Debit Note");
    await CNDN.navigateToCreditDebitNotePage();
    await CNDN.selectmandarorydetailsforcredit(invoiceData[0].customer_name);
    await CNDN.selectreferenceinvoice(invoiceData[0].InvoiceNo);
    await CNDN.verifyVAT();
    await CNDN.verifyNormalChargeCalculations(testInfo);
    await CNDN.verifyVatCalculations(testInfo);
    await CNDN.verifyGrandTotal();
    await CNDN.saveCreditNote();
    await CNDN.extractAndSaveCreditNoteData("CommonData/Credit_Note_shared_data.txt")
    await CNDN.approveCreditNote();
});

