import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';
import { attachNetworkGuards } from './helpers/network.helper';

test('branch and warehouse selectors persist and headers are sent', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  await loginAsAdmin(page);

  const branch = page.getByTestId('branch-switcher');
  const warehouse = page.getByTestId('warehouse-switcher');
  await expect(branch).toBeVisible();
  await expect(warehouse).toBeVisible();

  const branchId = await page.evaluate(() => localStorage.getItem('pharmacy_selected_branch_id'));
  const warehouseId = await page.evaluate(() => localStorage.getItem('pharmacy_selected_warehouse_id'));
  expect(branchId, 'Branch context missing: seed/access data likely missing').toBeTruthy();
  expect(warehouseId, 'Warehouse context missing: seed/access data likely missing').toBeTruthy();

  let checked = false;
  await page.route('**/api/**', async (route) => {
    const headers = route.request().headers();
    if (!checked && route.request().url().includes('/inventory')) {
      checked = true;
      expect(headers['x-branch-id']).toBeTruthy();
      expect(headers['x-warehouse-id']).toBeTruthy();
    }
    await route.continue();
  });

  await page.goto('/inventory');
  await page.waitForLoadState('networkidle');

  await page.reload();
  const persistedBranchId = await page.evaluate(() => localStorage.getItem('pharmacy_selected_branch_id'));
  const persistedWarehouseId = await page.evaluate(() => localStorage.getItem('pharmacy_selected_warehouse_id'));
  expect(persistedBranchId).toBeTruthy();
  expect(persistedWarehouseId).toBeTruthy();

  guard.expectNoViolations();
});

