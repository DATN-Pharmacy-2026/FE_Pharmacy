import { expect, test } from '@playwright/test';

async function login(page: any, username: string, password: string) {
  await page.goto('/login');
  await expect(page.getByTestId('login-page')).toBeVisible();
  await page.getByTestId('login-email-input').fill(username);
  await page.getByTestId('login-password-input').fill(password);
  await page.getByTestId('login-submit-button').click();
  await page.waitForURL((url: URL) => !url.pathname.includes('/login'));
}

test.describe('Routing structure R4', () => {
  test('public default route uses public layout', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('public-layout')).toBeVisible();
    await expect(page.getByTestId('public-home-page')).toBeVisible();
    await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
    await expect(page.getByTestId('pos-layout')).toHaveCount(0);

    await page.goto('/products');
    await expect(page.getByTestId('public-product-list-page')).toBeVisible();
    await page.goto('/stores');
    await expect(page.getByTestId('public-stores-page')).toBeVisible();
  });

  test('admin route protected then works for admin', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login\?redirect=/);

    await login(page, process.env.DEMO_ADMIN_USERNAME || 'admin', process.env.DEMO_ADMIN_PASSWORD || 'admin123');
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByTestId('admin-layout')).toBeVisible();
    await expect(page.getByTestId('admin-sidebar')).toBeVisible();

    await page.goto('/admin/products');
    await expect(page.getByTestId('admin-products-page')).toBeVisible();
    await page.goto('/admin/inventory');
    await expect(page.getByTestId('admin-inventory-page')).toBeVisible();
  });

  test('cashier denied admin but allowed pos', async ({ page }) => {
    await login(page, process.env.DEMO_CASHIER_USERNAME || 'cashier.branch1', process.env.DEMO_CASHIER_PASSWORD || '123456');
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/pos');
    await expect(page.getByTestId('pos-layout')).toBeVisible();
    await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
  });

  test('customer allowed public but denied admin/pos', async ({ page }) => {
    await login(page, process.env.DEMO_CUSTOMER_USERNAME || 'customer1', process.env.DEMO_CUSTOMER_PASSWORD || '123456');
    await page.goto('/');
    await expect(page.getByTestId('public-layout')).toBeVisible();
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/pos');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
  });

  test('legacy routes redirect to admin while products stays public', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.goto('/inventory');
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.goto('/products');
    await expect(page.getByTestId('public-product-list-page')).toBeVisible();
  });
});
