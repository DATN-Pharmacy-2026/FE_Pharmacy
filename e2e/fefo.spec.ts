import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';

const fefoProductId = process.env.DEMO_FEFO_PRODUCT_ID || 'demo-product-id';

test('fefo flow', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/fefo');
  await expect(page.getByTestId('fefo-page')).toBeVisible();

  await page.getByTestId('fefo-product-select').fill(fefoProductId);
  await page.getByTestId('fefo-quantity-input').fill('1');
  await page.getByTestId('fefo-submit-button').click();

  const unavailable = page.getByText(/fefo chua ho tro trong demo|fefo chưa hỗ trợ trong demo/i);
  const resultTable = page.getByTestId('fefo-result-table');
  const insufficient = page.getByTestId('fefo-insufficient-stock-alert');

  if (await unavailable.count()) {
    await expect(unavailable.first()).toBeVisible();
  } else {
    await expect(resultTable.or(insufficient)).toBeVisible();
  }
});
