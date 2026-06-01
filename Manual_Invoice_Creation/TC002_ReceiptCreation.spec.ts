import test from "@playwright/test";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { loginpage } from "../EnabillPages/loginpage";
import { ReceiptCreationPage } from "../EnabillPages/Receipt";
import { readAllSharedInvoices } from "../utils/readSharedInvoiceData";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify settlement creation using manually generated invoice with receipt', async ({ page }) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const receipt = new ReceiptCreationPage(page);
    const invoiceData = readAllSharedInvoices('Manual_shared_invoice_data.txt');

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    // await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Receipt");
    await receipt.navigateToReceiptCreationPage();
    await receipt.selectCustomeforReceiptCreation(invoiceData[0].customer_name);
    await receipt.MandaroryFieldsForReceipt("Normal", "Cheque", "SLIP123", invoiceData[0].Amount, "INST12345", "XOF");
    await receipt.selectInvoceNumberFromFlow(invoiceData[0].InvoiceNo);
    await receipt.saveReceiptCreation();
    await receipt.approveReceiptCreation();
    //await page.waitForTimeout(2000);
});