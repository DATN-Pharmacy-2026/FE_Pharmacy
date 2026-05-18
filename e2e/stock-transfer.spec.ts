import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';
import { expectCleanUnavailableState } from './helpers/assertions';

test('stock transfer flow', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/stock-transfers');
  await expect(page.getByTestId('stock-transfer-page')).toBeVisible();

  if (await page.getByText(/chua ho tro trong demo/i).count()) {
    await expectCleanUnavailableState(page);
  } else {
    await expect(page.getByTestId('stock-transfer-table')).toBeVisible();
  }
});
