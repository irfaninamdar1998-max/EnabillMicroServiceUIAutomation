import test from "@playwright/test";
import { InvoiceCreationPage } from "../EnabillPages/InvoiceCreationPage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { loginpage } from "../EnabillPages/loginpage";
import { InvoiceWorkflowPage } from "../EnabillPages/InvoiceWrokflow";
import { AutoInvoicePage } from "../EnabillPages/AutoInvoicePage";
import * as fs from 'fs';
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify auto invoice is created successfully', async ({ page }) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const invoice = new InvoiceCreationPage(page);
    const IworkFlow = new InvoiceWorkflowPage(page);
    const autoinvoice = new AutoInvoicePage(page);

    const filePath = 'CommonData/Auto_shared_invoice_data.txt';
    // ✅ CLEAR FILE (NO HEADER, NO CSV)
    fs.writeFileSync(filePath, "", "utf8");

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    // await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Auto Invoice");
    await autoinvoice.navigateToAutoInvoicePage();
    await autoinvoice.selectCustomerForAutoInvoice("AutoInvoiceCustomer", "Evergreen Marine");
    await autoinvoice.selectprocessibleventForAutoInvoice("JobOrder");
    await autoinvoice.saveAutoInvoiceCreation();

    const invoiceDetails = await autoinvoice.processGeneratedAutoInvoice111(filePath, "Rejected", "Testing Rejection from Automation");

});