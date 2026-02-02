import test from "@playwright/test";
import { InvoiceCreationPage } from "../EnabillPages/InvoiceCreationPage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { loginpage } from "../EnabillPages/loginpage";
import { ReceiptCreationPage } from "../EnabillPages/Receipt";
import { InvoiceWorkflowPage } from "../EnabillPages/InvoiceWrokflow";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify manual invoice is created successfully', async ({ page }) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const invoice = new InvoiceCreationPage(page);

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    await navigation.chnagesite();
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Manual Invoice Request");
    await invoice.navigateToInvoiceCreationPage('Manual Invoice Requests Workflow');
    await invoice.selectCustomer("Pratibha");
    await invoice.selectEventAndGoToDetails("Test Invoice Description", "Pratibha");
    await invoice.CheckCustomer("Pratibha");
    await invoice.goToInvoiceDetails();
    await invoice.CaluculateChargesOnAdvanceScreen();
    await invoice.submitCharges();

    // ✅ STEP 4: NOW call invoice processing
    const invoiceDetails = await invoice.processAllGeneratedInvoices('CommonData/Manual_shared_invoice_data.txt');

    // // 🔹 Safety check
    // if (invoiceDetails.length === 0) {
    //     throw new Error("No invoice data returned");
    // }

});