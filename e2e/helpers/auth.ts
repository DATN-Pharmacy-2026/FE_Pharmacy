import { expect, Page } from '@playwright/test';

const adminUser = process.env.DEMO_ADMIN_EMAIL || process.env.DEMO_ADMIN_USERNAME || 'admin';
const adminPass = process.env.DEMO_ADMIN_PASSWORD || 'admin123';
const staffUser = process.env.DEMO_STAFF_EMAIL || process.env.DEMO_STAFF_USERNAME || adminUser;
const staffPass = process.env.DEMO_STAFF_PASSWORD || adminPass;
const cashierUser = process.env.DEMO_CASHIER_EMAIL || process.env.DEMO_CASHIER_USERNAME || staffUser;
const cashierPass = process.env.DEMO_CASHIER_PASSWORD || staffPass;

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await expect(page.getByTestId('login-email-input')).toBeVisible();
  await page.getByTestId('login-email-input').fill(username);
  await page.getByTestId('login-password-input').fill(password);
  await page.getByTestId('login-submit-button').click();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 20000 });
  await expect(page.getByTestId('app-header')).toBeVisible();
}

export async function loginAsAdmin(page: Page) {
  await login(page, adminUser, adminPass);
}

export async function loginAsStaff(page: Page) {
  await login(page, staffUser, staffPass);
}

export async function loginAsCashier(page: Page) {
  await login(page, cashierUser, cashierPass);
}

export async function logout(page: Page) {
  await page.getByTestId('user-menu').click();
  const dropdownLogout = page.getByRole('menuitem', { name: /dang xuat|đăng xuất|logout/i });
  if (await dropdownLogout.count()) {
    await dropdownLogout.first().click();
  } else {
    await page.getByTestId('logout-button').first().click({ force: true });
  }
  await expect(page).toHaveURL(/\/login/);
}
