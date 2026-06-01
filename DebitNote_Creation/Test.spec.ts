import { test } from "@playwright/test";
import { validateAccountPeriodFromAPI } from "../EnabillPages/CommonPage";
import { AccountPage } from "../EnabillPages/AccountPage";


const siteName = "WEST TERMINAL";
const invoiceDate = "2026-05-15";

test('Verify manual invoice is created successfully1', async ({ page }) => {
    const Account = new AccountPage(page);

    const status = await Account.validateAccountPeriodFromAPI(
        siteName,
        invoiceDate
    );

    console.log("Account Period Status:", status);

});

