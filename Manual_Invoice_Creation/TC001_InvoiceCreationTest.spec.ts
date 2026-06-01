import { test } from "@playwright/test";
import { InvoiceCreationPage } from "../EnabillPages/InvoiceCreationPage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { loginpage } from "../EnabillPages/loginpage";
import * as fs from 'fs';
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify manual invoice is created successfully', async ({ page }) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const invoice = new InvoiceCreationPage(page);

    const filePath = 'CommonData/Manual_shared_invoice_data.txt';

    // ✅ CLEAR FILE (NO HEADER, NO CSV)
    fs.writeFileSync(filePath, "", "utf8");

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Manual Invoice Request");
    await invoice.navigateToInvoiceCreationPage('Manual Invoice Requests Workflow');
    await invoice.selectCustomer("ANGELONE");
    await invoice.selectEventAndGoToDetails("Test Invoice Description", "ANGELONE");
    await invoice.CheckCustomer("ANGELONE");
    await invoice.goToInvoiceDetails();
    await invoice.CaluculateChargesOnAdvanceScreen();
    await invoice.submitCharges();

    const invoiceDetails = await invoice.processAllGeneratedInvoices1(filePath, 'Approved');

});