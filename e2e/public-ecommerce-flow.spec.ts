import { expect, test } from '@playwright/test';

async function login(page: any, username: string, password: string) {
  await page.goto('/login');
  await expect(page.getByTestId('login-page')).toBeVisible();
  await page.getByTestId('login-email-input').fill(username);
  await page.getByTestId('login-password-input').fill(password);
  await page.getByTestId('login-submit-button').click();
  await page.waitForURL((url: URL) => !url.pathname.includes('/login'));
}

test.describe('Public ecommerce flow R6', () => {
  test('public UI is mobile responsive and hides admin actions', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/products');
    await expect(page.getByTestId('public-layout')).toBeVisible();
    await expect(page.getByTestId('public-header')).toBeVisible();
    await expect(page.getByTestId('product-edit-button')).toHaveCount(0);
    await expect(page.getByTestId('product-delete-button')).toHaveCount(0);
    await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
    const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflowX).toBeFalsy();
  });

  test('public browsing and product detail', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('public-home-page')).toBeVisible();
    await expect(page.getByTestId('public-layout')).toBeVisible();
    await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
    await expect(page.getByTestId('pos-layout')).toHaveCount(0);

    await page.goto('/products');
    await expect(page.getByTestId('public-product-list-page')).toBeVisible();
    await expect(page.getByTestId('public-product-search-input')).toBeVisible();

    const detailLink = page.getByTestId('public-product-detail-link').first();
    if (await detailLink.count()) {
      await detailLink.click();
      await expect(page.getByTestId('public-product-detail-page')).toBeVisible();
      await expect(page.getByTestId('public-product-name')).toBeVisible();
      await expect(page.getByTestId('public-product-price')).toBeVisible();
    }
  });

  test('cart and checkout flow', async ({ page }) => {
    await page.goto('/products');
    const addButton = page.getByTestId('public-add-to-cart-button').first();
    if (await addButton.count()) {
      await addButton.click();
    }

    await page.goto('/cart');
    await expect(page.getByTestId('public-cart-page')).toBeVisible();

    if (await page.getByTestId('cart-item').count()) {
      await page.getByTestId('checkout-button').click();
      await expect(page.getByTestId('public-checkout-page')).toBeVisible();
      await page.getByTestId('checkout-payment-method-select').selectOption('COD');
      await page.getByTestId('checkout-submit-button').click();
      await expect(page.getByTestId('checkout-success-message').or(page.getByTestId('checkout-error-message'))).toBeVisible();
    }
  });

  test('my orders requires login and customer can view', async ({ page }) => {
    await page.goto('/my-orders');
    await expect(page).toHaveURL(/\/login\?redirect=/);

    await login(
      page,
      process.env.DEMO_CUSTOMER_USERNAME || 'customer1',
      process.env.DEMO_CUSTOMER_PASSWORD || '123456',
    );
    await page.goto('/my-orders');
    await expect(page.getByTestId('public-my-orders-page')).toBeVisible();
  });

  test('customer cannot access admin or pos', async ({ page }) => {
    await login(
      page,
      process.env.DEMO_CUSTOMER_USERNAME || 'customer1',
      process.env.DEMO_CUSTOMER_PASSWORD || '123456',
    );
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/pos');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
  });
});
