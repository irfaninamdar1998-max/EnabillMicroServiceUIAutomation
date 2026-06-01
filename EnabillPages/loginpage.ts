import { expect, Page } from '@playwright/test';
import { measureActionTime } from '../helpers/performancehelper';


export class loginpage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async UserNamePassword(username: string, Password: string, getTitle: string, Measuretimefor: string) {
        await this.page.goto('https://prepaclx.logstarerp.com/uen/apppallet');
        await this.page.getByPlaceholder('Username').fill(username);
        await this.page.getByPlaceholder('Password').fill(Password);

        // Measure time from login click to expected title
        await measureActionTime(
            this.page,
            async () => {
                // First element: Click login button
                await this.page.getByRole('button', { name: 'Login' }).click();
            },
            async () => {
                // Second element: Wait for expected title
                await expect(this.page).toHaveTitle(getTitle);

            },
            'Login Page Load',


        );


    }

}