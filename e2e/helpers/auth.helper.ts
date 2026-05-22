import { expect, Page } from '@playwright/test';
import { TEST_DATA } from './test-data';

export async function loginAsAdmin(page: Page) {
  await page.goto('/login');

  const username = page.getByTestId('login-email-input').or(page.locator('input[name="username"], input[name="email"], #username'));
  const password = page.getByTestId('login-password-input').or(page.locator('input[name="password"], #password'));
  const submit = page.getByTestId('login-submit-button').or(page.getByRole('button', { name: /login|sign in|dang nh?p/i }));

  await username.fill(TEST_DATA.adminUsername);
  await password.fill(TEST_DATA.adminPassword);
  await submit.click();

  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 });
}

export async function expectLoggedIn(page: Page) {
  await expect(page.getByTestId('app-header')).toBeVisible();
}
