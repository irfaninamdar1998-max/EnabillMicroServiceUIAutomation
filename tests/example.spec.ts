import { test, expect } from '@playwright/test';
import { loginpage } from '../utils/Login';
import { RailModule } from '../utils/rail-helpers';
import { generateRandomValue } from '../utils/test-helpers';
import { ActivtyEntity } from '../utils/Locators/MastersLocators';
const Credentials = JSON.parse(JSON.stringify(require("../utils/LoginCredentials.json")));

test('Activity Entity', async ({ page }) => {
  const login = new loginpage(page);
  const rail = new RailModule(page);
  let code: string;
  let name: string;

  await test.step('Step 1: Loin to Rail Mocroservice', async () => {
    await login.UserNamePass(Credentials.username, Credentials.password);
  });

  await test.step('Step 2: Go to Rail Microservice', async () => {
    await rail.railoperation();
  });

  await test.step('Step 3: Create Activity Entities', async () => {
    await page.locator(ActivtyEntity.MastersMenu).click();
    await expect(page.locator("//h2[normalize-space()='Add Activity Entity']")).toBeVisible();
    await page.locator(ActivtyEntity.ActivityEntitiesMenu).click();
    await expect(page.locator("//h2[normalize-space()='Add Activity Entity']")).toBeVisible();
    await page.waitForTimeout(2000);
    const code = await generateRandomValue(6);
    const name = await generateRandomValue(10);
    console.log(code);
    console.log(name);
    await page.locator("//input[@formcontrolname='Code']").fill(code);
    await page.locator("//input[@formcontrolname='Name']").fill(name);
    await page.waitForTimeout(5000);
    await page.locator("//button[@type='submit']").click();
    await page.waitForTimeout(5000);
  });
  // verify in table
  await test.step('Step 4: Verify entry in table', async () => {
    const row = page.locator(`tr:has-text("${code}"):has-text("${name}")`);
    await page.waitForTimeout(5000);
    await expect(row).toBeVisible();
    await page.waitForTimeout(5000);
  });
})