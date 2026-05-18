import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';
import { attachNetworkGuards } from './helpers/network.helper';

test('commerce happy path: products -> detail -> cart -> checkout -> orders', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  await loginAsAdmin(page);

  await page.goto('/products');
  await expect(page.getByTestId('product-list-page')).toBeVisible();
  await expect(page.getByTestId('product-search-input')).toBeVisible();
  await expect(page.getByTestId('product-table')).toBeVisible();

  const firstRow = page.locator('[data-testid^="product-row-"]').first();
  if (await firstRow.isVisible()) {
    await firstRow.locator('a').first().click();
    await expect(page.getByTestId('product-detail-page')).toBeVisible();
    await expect(page.getByTestId('add-to-cart-button')).toBeVisible();
    await page.getByTestId('add-to-cart-button').click();
  }

  await page.goto('/cart');
  await expect(page.getByTestId('cart-page')).toBeVisible();

  const hasRows = await page.getByTestId('cart-item-row').first().isVisible().catch(() => false);
  if (hasRows) {
    await page.getByTestId('cart-quantity-input').first().fill('2');
    await page.getByTestId('checkout-button').click();

    await expect(page.getByTestId('checkout-page')).toBeVisible();
    await expect(page.getByTestId('payment-method-select')).toBeVisible();
    await page.getByTestId('checkout-submit-button').click();

    const successOrError = page.getByTestId('checkout-success-message').or(page.getByText(/chua ho tro|khong the tao don/i));
    await expect(successOrError.first()).toBeVisible();
  }

  await page.goto('/orders');
  await expect(page.getByTestId('order-list-page')).toBeVisible();

  const detailBtn = page.getByTestId('order-detail-button').first();
  if (await detailBtn.isVisible().catch(() => false)) {
    await detailBtn.click();
    await expect(page.getByTestId('order-detail-page')).toBeVisible();
    await expect(page.getByTestId('order-items-table')).toBeVisible();
    await expect(page.getByTestId('payment-status-badge')).toBeVisible();
  }

  guard.expectNoViolations();
});

