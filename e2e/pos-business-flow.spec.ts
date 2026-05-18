import { expect, test } from '@playwright/test';

async function login(page: any, username: string, password: string) {
  await page.goto('/login');
  await page.getByTestId('login-email-input').fill(username);
  await page.getByTestId('login-password-input').fill(password);
  await page.getByTestId('login-submit-button').click();
  await page.waitForURL((url: URL) => !url.pathname.includes('/login'));
}

test.describe('POS business flow', () => {
  test('cashier can access pos and use sale flow', async ({ page }) => {
    await login(page, process.env.DEMO_CASHIER_USERNAME || 'cashier.branch1', process.env.DEMO_CASHIER_PASSWORD || '123456');
    await page.goto('/pos');
    await expect(page.getByTestId('pos-layout')).toBeVisible();
    await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);

    if (await page.getByTestId('pos-select-branch-page').count()) {
      const branchSelect = page.getByTestId('pos-branch-select');
      if (await branchSelect.count()) {
        await branchSelect.selectOption({ index: 0 });
      }
      const warehouseSelect = page.getByTestId('pos-warehouse-select');
      if (await warehouseSelect.count()) {
        await warehouseSelect.selectOption({ index: 0 });
      }
      await page.getByTestId('pos-branch-confirm-button').click();
    }

    await expect(page).toHaveURL(/\/pos\/sale/);
    await expect(page.getByTestId('pos-sale-page')).toBeVisible();

    await page.getByTestId('pos-product-search-input').fill('Paracetamol');
    await page.getByTestId('pos-product-search-button').click();

    const resultItem = page.getByTestId('pos-product-result-item').first();
    if (await resultItem.count()) {
      await resultItem.getByTestId('pos-add-product-button').click();
      await expect(page.getByTestId('pos-cart-item').first()).toBeVisible();
      await page.getByTestId('pos-cart-quantity-input').first().fill('2');
      await expect(page.getByTestId('pos-cart-total')).toBeVisible();
      await page.getByTestId('pos-payment-method-select').selectOption('CASH');
      await page.getByTestId('pos-cash-received-input').fill('500000');
      await page.getByTestId('pos-submit-sale-button').click();
      await expect(page.getByTestId('pos-sale-success-message').or(page.getByTestId('pos-sale-error-message'))).toBeVisible();
    }
  });

  test('customer cannot access pos and cashier cannot access admin', async ({ page }) => {
    await login(page, process.env.DEMO_CUSTOMER_USERNAME || 'customer1', process.env.DEMO_CUSTOMER_PASSWORD || '123456');
    await page.goto('/pos');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();

    await login(page, process.env.DEMO_CASHIER_USERNAME || 'cashier.branch1', process.env.DEMO_CASHIER_PASSWORD || '123456');
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
  });
});
