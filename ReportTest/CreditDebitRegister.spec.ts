import { test } from "@playwright/test";
import { loginpage } from "../EnabillPages/loginpage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { CreditDebitPage } from "../EnabillPages/creditDebitNotePage";
import { readAllDebitNote } from "../utils/readSharedDebitNoteData";
import { CreditDebitReportPage } from "../EnabillPages/CreditDebitRegisterReport";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Test Credit Debit Register Report', async ({ page }) => {
    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const CNDN = new CreditDebitPage(page);
    const CreditDebit = new CreditDebitReportPage(page);
    const DebitNoteData = readAllDebitNote('Debit_Note_shared_data.txt');




    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');
    await navigation.navigatetoReports();
    await navigation.SearchNavigationPage("Credit");
    await CreditDebit.NavigateToCreditDebitRegister();
    await CreditDebit.VerifyCreditDebitRegisterDataFilters();
    await CreditDebit.extractDataFromCreditDebitRegister(DebitNoteData[0].DebitNote);

});