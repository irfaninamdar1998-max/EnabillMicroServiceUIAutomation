import test from "@playwright/test";
import { loginpage } from "../EnabillPages/loginpage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { PeriodicVoucher } from "../EnabillPages/PeriodicVoucher";
import { InvoiceCreationPage } from "../EnabillPages/InvoiceCreationPage";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));



test('Verify periodic voucher is created successfully', async ({ page, }, testInfo) => {

    const login = new loginpage(page);
    const loginPage = new loginpage(page);
    const navigation = new NavigationPage(page);
    const invoice = new InvoiceCreationPage(page);
    const periodicVoucher = new PeriodicVoucher(page);

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Manual Invoice Request");
    await invoice.navigateToInvoiceCreationPage('Manual Invoice Requests Workflow');
    await invoice.selectCustomer("BlueWave Freight");
    await invoice.selectEventAndGoToDetails("Test Invoice Description", "BlueWave Freight");
    await invoice.CheckCustomer("BlueWave Freight");
    await periodicVoucher.ParkChargesPeriodicly();
    await invoice.goToInvoiceDetails();
    await invoice.CaluculateChargesOnAdvanceScreen1();
    await invoice.submitCharges();


    await navigation.SearchNavigationPage("Periodic Invoice Request");
    await periodicVoucher.navigateToPeriodicVoucher();
    await periodicVoucher.OpenPeriodicCharges("BlueWave Freight");
    // await periodicVoucher.SearchTriggersThroughBooking("1667775555586");
    await periodicVoucher.SelectAllTrigger();
    await periodicVoucher.SubmitPeriodicCharges();
    await periodicVoucher.processAllGeneratedInvoicesPeriodic('CommonData/Periodic_shared_invoice_data.txt');
});