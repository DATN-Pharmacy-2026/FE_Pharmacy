import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';
import { selectBranch, selectWarehouse } from './helpers/navigation';
import { expectCleanUnavailableState } from './helpers/assertions';

test('inventory and goods receipt flow', async ({ page }) => {
  await loginAsAdmin(page);
  await selectBranch(page);
  await selectWarehouse(page);

  await page.goto('/inventory');
  await expect(page.getByTestId('inventory-page')).toBeVisible();
  await expect(page.getByTestId('inventory-table').or(page.getByText(/khong co ton kho|không có tồn kho/i))).toBeVisible();

  await page.goto('/batches');
  await expect(page.getByTestId('batch-page')).toBeVisible();
  await expect(page.getByTestId('batch-table').or(page.getByText(/khong co lo hang|không có lô hàng/i))).toBeVisible();

  await page.goto('/goods-receipts');
  await expect(page.getByTestId('goods-receipt-page')).toBeVisible();
  if (await page.getByText(/chua ho tro trong demo/i).count()) {
    await expectCleanUnavailableState(page);
  } else {
    await expect(page.getByTestId('goods-receipt-table')).toBeVisible();
  }
});
