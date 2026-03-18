import test from "@playwright/test";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { loginpage } from "../EnabillPages/loginpage";
import { InvoiceWorkflowPage } from "../EnabillPages/InvoiceWrokflow";
import { readAllSharedInvoices } from "../utils/readSharedInvoiceData";
import { InvoiceCreationPage } from "../EnabillPages/InvoiceCreationPage";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify customer change while creating manual invoice', async ({ page }) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const invoice = new InvoiceCreationPage(page);

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Manual Invoice Request");
    await invoice.navigateToInvoiceCreationPage('Manual Invoice Requests Workflow');
    await invoice.selectCustomer("MMJ LOGISTICS");
    await invoice.selectEventAndGoToDetails("Test Invoice Description", "MMJ LOGISTICS");
    await invoice.CheckCustomer("MMJ LOGISTICS");
    await invoice.ChangeCustomer("MMJ LOGISTICS", "RoyalStar Envecon");
    await invoice.CheckCustomer("RoyalStar Envecon");
    await invoice.goToInvoiceDetails();
    await invoice.CaluculateChargesOnAdvanceScreen();
    await invoice.submitCharges();

    // ✅ STEP 4: NOW call invoice processing
    const invoiceDetails = await invoice.processAllGeneratedInvoices('CommonData/Change_Customer_Manual_shared_invoice_data.txt', 'Approved');

});