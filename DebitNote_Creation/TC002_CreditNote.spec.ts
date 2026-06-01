import test from "@playwright/test";
import { loginpage } from "../EnabillPages/loginpage";
import { CreditDebitPage } from "../EnabillPages/creditDebitNotePage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { readAllSharedInvoices } from "../utils/readSharedInvoiceData";
import { readAllDebitNote } from "../utils/readSharedDebitNoteData";
import { readAllCreditNote } from "../utils/readSharedCreditNoteData";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify credit note creation using debit note reference invoice with full credit', async ({ page }, testInfo) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const CNDN = new CreditDebitPage(page)
    const DebitNoteData = readAllDebitNote('Debit_Note_shared_data.txt');

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');
    // await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Credit/Debit Note");
    await CNDN.navigateToCreditDebitNotePage();
    await CNDN.selectmandarorydetailsforcredit(DebitNoteData[0].customer_name);
    await CNDN.selectreferenceinvoice(DebitNoteData[0].DebitNote);
    await CNDN.verifyVAT();
    await CNDN.verifyNormalChargeCalculations(testInfo);
    await CNDN.verifyVatCalculations(testInfo);
    await CNDN.verifyGrandTotal();
    await CNDN.saveCreditNote();
    await CNDN.extractAndSaveCreditNoteData("CommonData/Credit_Note_shared_data.txt")
    await CNDN.approveCreditNote();
});





// test('Credit Note Creation 03', async ({ page }, testInfo) => {

//     const login = new loginpage(page);
//     const navigation = new NavigationPage(page);
//     const CNDN = new CreditDebitPage(page)
//     const invoiceData = readSharedInvoiceData();

//     await login.UserNamePassword(
//         loginTestData.username,
//         loginTestData.Password,
//         loginTestData.UserManagement,
//         'Navigate Login To Micriservice page1');
//     await navigation.chnagesite();
//     await navigation.navigatetoInvoiceandReceiptservice();
//     await navigation.SearchNavigationPage("Credit/Debit Note");
//     await CNDN.navigateToCreditDebitNotePage();
//     await CNDN.selectmandarorydetailsforcredit(invoiceData.customer_name);
//     await CNDN.verifyReferenceInvoiceAppearsInDropdown(invoiceData.InvoiceNo);
//     await CNDN.verifyNormalChargeCalculations(testInfo);
//     await CNDN.verifyVatCalculations(testInfo);
//     await CNDN.saveCreditNote();
//     await CNDN.approveCreditNote();
// });

