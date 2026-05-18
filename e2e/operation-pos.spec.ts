import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';
import { attachNetworkGuards } from './helpers/network.helper';

test('operation and pos happy path', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  await loginAsAdmin(page);

  await page.goto('/branches');
  await expect(page.getByTestId('branch-page')).toBeVisible();

  await page.goto('/warehouses');
  await expect(page.getByTestId('warehouse-page')).toBeVisible();

  await page.goto('/inventory');
  await expect(page.getByTestId('inventory-page')).toBeVisible();
  await expect(page.getByTestId('inventory-table')).toBeVisible();

  await page.goto('/batches');
  await expect(page.getByTestId('batch-page')).toBeVisible();
  await expect(page.getByTestId('batch-table')).toBeVisible();

  await page.goto('/fefo');
  await expect(page.getByTestId('fefo-page')).toBeVisible();
  await expect(page.getByTestId('fefo-quantity-input')).toBeVisible();

  await page.goto('/pos');
  await expect(page.getByTestId('pos-page')).toBeVisible();
  await expect(page.getByTestId('pos-product-search')).toBeVisible();
  await expect(page.getByTestId('pos-cart')).toBeVisible();

  await page.goto('/receipts');
  await expect(page.getByTestId('receipt-list-page')).toBeVisible();

  await page.goto('/store-verify');
  await expect(page.getByTestId('store-verify-page')).toBeVisible();
  await expect(page.getByTestId('barcode-input')).toBeVisible();

  guard.expectNoViolations();
});

