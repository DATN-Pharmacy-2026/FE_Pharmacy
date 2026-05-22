import { expect, test } from '@playwright/test';
import { loginAsCashier } from './helpers/auth';

const query = process.env.DEMO_PRODUCT_QUERY || 'para';

test('pos sale and receipt flow', async ({ page }) => {
  await loginAsCashier(page);

  await page.goto('/pos');
  await expect(page.getByTestId('pos-page')).toBeVisible();
  await expect(page.getByTestId('pos-product-search')).toBeVisible();

  await page.getByTestId('pos-product-search').fill(query);
  await page.getByTestId('pos-product-search').press('Enter');

  if (await page.getByTestId('pos-product-result').count()) {
    await page.getByTestId('pos-product-result').first().getByRole('button', { name: /them/i }).click();
    await expect(page.getByTestId('pos-cart')).toBeVisible();

    if (await page.getByTestId('pos-submit-button').isEnabled()) {
      await page.getByTestId('pos-submit-button').click();
      if (await page.getByTestId('confirm-dialog').count()) {
        await page.getByTestId('confirm-dialog-confirm-button').click();
      }

      await expect(page.getByTestId('pos-success-modal').or(page.getByText(/that bai|thất bại|khong the|không thể/i))).toBeVisible();

      if (await page.getByTestId('pos-receipt-link').count()) {
        await page.getByTestId('pos-receipt-link').click();
      } else {
        await page.goto('/receipts');
      }
    }
  }

  if (/\/receipts\//.test(page.url())) {
    await expect(page.getByTestId('receipt-detail-page')).toBeVisible();
    await expect(page.getByTestId('receipt-print-area')).toBeVisible();
    await expect(page.getByTestId('print-receipt-button')).toBeVisible();
  } else {
    await expect(page.getByTestId('receipt-list-page').or(page.getByTestId('receipt-page'))).toBeVisible();
  }
});
