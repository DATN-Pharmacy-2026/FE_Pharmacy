import { expect, test } from '@playwright/test';

async function login(page: any, username: string, password: string) {
  await page.goto('/login');
  await page.getByTestId('login-email-input').fill(username);
  await page.getByTestId('login-password-input').fill(password);
  await page.getByTestId('login-submit-button').click();
  await page.waitForURL((url: URL) => !url.pathname.includes('/login'));
}

test.describe('RBAC Route Guard', () => {
  test('unauthenticated user is redirected with redirect query', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.goto('/pos/sale');
    await expect(page).toHaveURL(/\/login\?redirect=/);
  });

  test('admin can access admin pages and menu', async ({ page }) => {
    await login(page, process.env.DEMO_ADMIN_USERNAME || 'admin', process.env.DEMO_ADMIN_PASSWORD || 'admin123');
    await page.goto('/admin/dashboard');
    await expect(page.getByTestId('admin-layout')).toBeVisible();
    await expect(page.getByTestId('admin-sidebar')).toBeVisible();
    await expect(page.getByTestId('admin-menu-item-dashboard')).toBeVisible();
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/admin\/users/);
    await page.goto('/admin/settings');
    await expect(page).toHaveURL(/\/admin\/settings/);
  });

  test('cashier cannot access admin but can access pos', async ({ page }) => {
    await login(page, process.env.DEMO_CASHIER_USERNAME || 'cashier.branch1', process.env.DEMO_CASHIER_PASSWORD || '123456');
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/admin/inventory');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/pos');
    await expect(page).toHaveURL(/\/pos/);
  });

  test('customer cannot access admin or pos', async ({ page }) => {
    await login(page, process.env.DEMO_CUSTOMER_USERNAME || 'customer1', process.env.DEMO_CUSTOMER_PASSWORD || '123456');
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/pos');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
  });

  test('report viewer can access reports but not inventory/settings', async ({ page }) => {
    await login(page, process.env.DEMO_REPORT_VIEWER_USERNAME || 'report.viewer', process.env.DEMO_REPORT_VIEWER_PASSWORD || '123456');
    await page.goto('/admin/reports');
    await expect(page).toHaveURL(/\/admin\/reports/);
    await page.goto('/admin/audit-logs');
    await expect(page).toHaveURL(/\/admin\/audit-logs/);
    await page.goto('/admin/inventory');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/admin/settings');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
  });
});
