import test from "@playwright/test";
import { loginpage } from "../EnabillPages/loginpage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { CreditDebitPage } from "../EnabillPages/creditDebitNotePage";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify Debit Note is created successfully', async ({ page, }, testInfo) => {
    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const CNDN = new CreditDebitPage(page);

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    //await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Credit/Debit Note");
    await CNDN.navigateToCreditDebitNotePage();
    await CNDN.selectmandarorydetailsfordebit("RoyalStar Envecon");
    await CNDN.selectchargedetailsfordebit("HANDLING", "Handling Charges", "1", "5");
    await CNDN.selectchargedetailsfordebit("Storage Charges", "Storage Charges", "2", "6");

    await CNDN.verifyVAT();
    await CNDN.verifyNormalChargeCalculations(testInfo);
    await CNDN.verifyVatCalculations(testInfo);
    await CNDN.verifyGrandTotal();
    await CNDN.saveDebitNote();
    // await CNDN.extractAndSaveDebitData("CommonData/Debit_Note_shared_data.txt")
    await CNDN.invoiceApprovalwithAccountPeriod("Approved");
    await CNDN.extractAndSaveDebitData("CommonData/Debit_Note_shared_data.txt");
});
