import { expect, Page } from "@playwright/test";
import { request as playwrightRequest } from "@playwright/test";

export class AccountPage {

    readonly page: Page;

    // ✅ FULL HEADERS (from your cURL)
    private apiHeaders = {
        "Accept": "application/json, text/plain, */*",
        "Accept-Encoding": "gzip, deflate, br, zstd",
        "Accept-Language": "en-US,en;q=0.9",

        "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1bmlxdWVfbmFtZSI6IklyZmFuIEluYW1kYXIiLCJuYW1laWQiOiJpcmZhbi5pbmFtZGFyIiwidXBuIjoiaXJmYW4uaW5hbWRhciIsImVtYWlsIjoiaXJmYW4uaW5hbWRhckBlbnZlY29uLmNvbSIsInRpZCI6IjNlZDlhZDgyLTVhOGItNDNjZi05YjRhLWQwZGM0ajNkMzRhZSIsInZlciI6IjEuMCIsImlhdCI6MTc3ODgyNTAxMSwibmJmIjoxNzc4ODI1MDExLCJleHAiOjE3Nzg4NjgyMTEsImlzcyI6InVlLmVudmVjb24uY29tIiwiYXVkIjoic2VydmljZXMuZW52ZWNvbi5jb20ifQ.ZnSPtESIEsIsoXYTmkEF20PmNSwuPpVtQ2Vm92uxt84",

        "Connection": "keep-alive",

        "Origin": "https://prepaclx.logstarerp.com",
        "Referer": "https://prepaclx.logstarerp.com/",

        "RoleCode": "SSP",

        "Sec-Fetch-Dest": "empty",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Site": "same-site",

        "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",

        "X-Entity-ID": "1",
        "X-Entity-IDs": "1",

        "X-Session-Key": "711e66ad-10ce-4d00-8fc4-8d679eca5c86",

        "X-Site-ID": "1",

        "X-UserEmail-ID": "irfan inamdar",

        "XP-IsSuperUser": "false",

        "XP-UserAccountKey": "9479f633-47b9-4d49-aa67-016a59719947",

        "XP-userId": "131",

        "sec-ch-ua":
            '"Chromium";v="148", "Google Chrome";v="148", "Not/A)Brand";v="99"',

        "sec-ch-ua-mobile": "?0",

        "sec-ch-ua-platform": '"Windows"'
    };

    constructor(page: Page) {
        this.page = page;
    }

    // ✅ API VALIDATION
    async validateAccountPeriodFromAPI(
        siteName: string,
        invoiceDate: string
    ): Promise<"OPEN" | "CLOSED"> {

        const apiContext = await playwrightRequest.newContext();

        const response = await apiContext.get(
            "https://prepaclxapi.logstarerp.com/emn/emn/v1/FinancialYear",
            {
                headers: this.apiHeaders
            }
        );

        expect(response.status()).toBe(200);

        const data = await response.json();
        console.log("API Response Data:", data);
        const invDate = new Date(invoiceDate);

        // Step 1: filter by exact site
        const matchingSites = data.filter((item: any) =>
            item.SiteName.trim().toLowerCase() === siteName.trim().toLowerCase()
        );

        console.log("Matching Sites:", matchingSites);

        // Step 2: apply business conditions
        const selectedPeriod = matchingSites.find((item: any) =>
            item.IsActive === true &&
            invDate >= new Date(item.FromDate) &&
            invDate <= new Date(item.ToDate)
        );

        console.log("Selected Period:", selectedPeriod);

        // Step 3: result
        return selectedPeriod ? "OPEN" : "CLOSED";
    }
}
