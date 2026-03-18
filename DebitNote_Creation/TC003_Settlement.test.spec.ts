import test from "@playwright/test";
import { InvoiceCreationPage } from "../EnabillPages/InvoiceCreationPage";
import { NavigationPage } from "../EnabillPages/NavigationPage";
import { loginpage } from "../EnabillPages/loginpage";
import { SettlementPage } from "../EnabillPages/SettlementPage";
import { readAllCreditNote } from "../utils/readSharedCreditNoteData";
import { readAllDebitNote } from "../utils/readSharedDebitNoteData";
const loginTestData = JSON.parse(JSON.stringify(require("../EnabillTestData/LoginTestData.json")));


test('Verify settlement with debit and credit note', async ({ page }) => {

    const login = new loginpage(page);
    const navigation = new NavigationPage(page);
    const Settlement = new SettlementPage(page);
    const CreditNoteData = readAllCreditNote('Credit_Note_shared_data.txt');
    const DebitNoteData = readAllDebitNote('Debit_Note_shared_data.txt');

    await login.UserNamePassword(
        loginTestData.username,
        loginTestData.Password,
        loginTestData.UserManagement,
        'Navigate Login To Micriservice page1');

    await navigation.chnagesite(loginTestData.SiteSelection);
    await navigation.navigatetoInvoiceandReceiptservice();
    await navigation.SearchNavigationPage("Settlement");
    await Settlement.navigateToSettlemntPage();
    await Settlement.selectCustomerDetails(CreditNoteData[0].customer_name)
    await Settlement.selectCreditNote(CreditNoteData[0].CreditNote)
    await Settlement.selectInvoice_debitnoteNumber(DebitNoteData[0].DebitNote)
    await Settlement.SubmitSettlement();
    await Settlement.ApproveSettlement();
    await Settlement.CheckValidation(CreditNoteData[0].CreditNote, CreditNoteData[0].CreditNote, DebitNoteData[0].DebitNote)

});