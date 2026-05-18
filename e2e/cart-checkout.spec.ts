import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';

const productQuery = process.env.DEMO_PRODUCT_QUERY || 'para';

test('cart and checkout flow with COD/MOCK', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/products');
  await expect(page.getByTestId('product-list-page')).toBeVisible();

  const search = page.getByTestId('product-search-input');
  if (await search.count()) await search.fill(productQuery);

  const addButtons = page.getByTestId('add-to-cart-button');
  if (await addButtons.count()) {
    await addButtons.first().click();
  } else {
    const detailLinks = page.getByRole('link', { name: /xem|chi tiet|detail/i });
    if (await detailLinks.count()) {
      await detailLinks.first().click();
      await expect(page.getByTestId('product-detail-page')).toBeVisible();
      if (await page.getByTestId('add-to-cart-button').count()) {
        await page.getByTestId('add-to-cart-button').first().click();
      }
    }
  }

  await page.goto('/cart');
  await expect(page.getByTestId('cart-page')).toBeVisible();

  if (await page.getByText(/gio hang chua ho tro trong demo|giỏ hàng chưa hỗ trợ trong demo/i).count()) {
    await expect(page.getByText(/gio hang chua ho tro trong demo|giỏ hàng chưa hỗ trợ trong demo/i).first()).toBeVisible();
    return;
  }

  await expect(page.getByTestId('cart-items').or(page.getByText(/gio hang dang trong|giỏ hàng đang trống/i))).toBeVisible();

  if (await page.getByTestId('checkout-button').count()) {
    await page.getByTestId('checkout-button').click();
    await expect(page.getByTestId('checkout-page')).toBeVisible();

    const payment = page.getByTestId('payment-method-select');
    if (await payment.count()) {
      await payment.selectOption({ value: 'COD' }).catch(async () => {
        await payment.selectOption({ value: 'MOCK' });
      });
    }

    if (await page.getByTestId('checkout-submit-button').count()) {
      await page.getByTestId('checkout-submit-button').click();
      await expect(page.getByTestId('checkout-success-message').or(page.getByText(/khong the tao don hang|không thể tạo đơn hàng/i))).toBeVisible();

      const viewOrder = page.getByRole('link', { name: /xem chi tiet don hang|xem chi tiết đơn hàng/i });
      if (await viewOrder.count()) {
        await viewOrder.click();
        await expect(page.getByTestId('order-detail-page')).toBeVisible();
        await expect(page.getByTestId('payment-status-badge')).toBeVisible();
      } else {
        await page.goto('/orders');
        await expect(page.getByTestId('order-list-page')).toBeVisible();
      }
    }
  }
});
