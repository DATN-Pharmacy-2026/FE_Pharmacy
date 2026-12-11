import { expect, Page } from '@playwright/test';

const adminUser = process.env.E2E_ADMIN_EMAIL || process.env.DEMO_ADMIN_EMAIL || process.env.DEMO_ADMIN_USERNAME || 'admin';
const adminPass = process.env.E2E_ADMIN_PASSWORD || process.env.DEMO_ADMIN_PASSWORD || 'admin123';
const cashierUser = process.env.E2E_CASHIER_EMAIL || process.env.DEMO_CASHIER_EMAIL || process.env.DEMO_CASHIER_USERNAME || 'cashier.branch1';
const cashierPass = process.env.E2E_CASHIER_PASSWORD || process.env.DEMO_CASHIER_PASSWORD || '123456';
const customerUser = process.env.E2E_CUSTOMER_EMAIL || process.env.DEMO_CUSTOMER_EMAIL || process.env.DEMO_CUSTOMER_USERNAME || 'customer1';
const customerPass = process.env.E2E_CUSTOMER_PASSWORD || process.env.DEMO_CUSTOMER_PASSWORD || '123456';

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await expect(page.getByTestId('login-page')).toBeVisible();
  await expect(page.getByTestId('login-email-input')).toBeVisible();
  await page.getByTestId('login-email-input').fill(username);
  await page.getByTestId('login-password-input').fill(password);
  await page.getByTestId('login-submit-button').click();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 20_000 });
}

export async function loginAsAdmin(page: Page) {
  await login(page, adminUser, adminPass);
}

export async function loginAsCashier(page: Page) {
  await login(page, cashierUser, cashierPass);
}

export async function loginAsCustomer(page: Page) {
  await login(page, customerUser, customerPass);
}

export async function logout(page: Page) {
  const userMenu = page.getByTestId('user-menu');
  if (await userMenu.count()) {
    await userMenu.first().click();
  }
  const dropdownLogout = page.getByRole('menuitem', { name: /dang xuat|đăng xuất|logout/i });
  if (await dropdownLogout.count()) {
    await dropdownLogout.first().click();
  } else {
    const buttonLogout = page.getByTestId('logout-button');
    if (await buttonLogout.count()) {
      await buttonLogout.first().click({ force: true });
    }
  }
  await expect(page).toHaveURL(/\/login|\//);
}


export async function loginAsMockPaymentCustomer(page: Page, username: string) {
  const password = process.env.MOCK_PAYMENT_FIXTURE_PASSWORD;
  if (!password) throw new Error('MOCK_PAYMENT_FIXTURE_PASSWORD is required');
  await login(page, `${username}@example.invalid`, password);
}
