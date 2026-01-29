import test from "@playwright/test";
import { loginpage } from "../EnabillPages/loginpage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { CreditDebitPage } from "../EnabillPages/creditDebitNotePage";


test('Jeddah Debit Note Creation', async ({ page, }, testInfo) => {
    const loginPage = new loginpage(page);
    const navigation = new NavigationPage(page);
    const CNDN = new CreditDebitPage(page)

    await loginPage.UserNamePassword(
        'irfan.inamdar',
        'Pass@123',
        'User Management System',
        'Navigate Login To Micriservice page'
    );
    await navigation.chnagesite();
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Credit/Debit Note")
    await CNDN.navigateToCreditDebitNotePage()
    await CNDN.selectmandarorydetailsfordebit("MMJ LOGISTICS");
    await CNDN.selectchargedetailsfordebit("Handling Charges", "Handling Charges", "1", "5");
    await CNDN.selectchargedetailsfordebit("Storage Charges", "Storage Charges", "2", "6");

    await CNDN.verifyVAT();
    await CNDN.verifyNormalChargeCalculations(testInfo);
    await CNDN.verifyVatCalculations(testInfo);
    await CNDN.verifyGrandTotal();
    await CNDN.saveDebitNote();
    await CNDN.extractAndSaveDebitData("CommonData/Debit_Note_shared_data.txt")
    await CNDN.approveDebitNote();
});
