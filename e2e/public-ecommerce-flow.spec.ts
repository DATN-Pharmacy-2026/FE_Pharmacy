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

    await page.goto('/products');
    await expect(page.getByTestId('public-product-list-page')).toBeVisible();

    const detailLink = page.getByTestId('public-product-detail-link').first();
    if (await detailLink.count()) {
      await detailLink.click();
      await expect(page.getByTestId('public-product-detail-page')).toBeVisible();
    }
  });

  test('cart and checkout flow', async ({ page }) => {
    await page.goto('/products');
    const addButton = page.getByTestId('public-add-to-cart-button').first();
    if (await addButton.count()) await addButton.click();

    await page.goto('/cart');
    await expect(page.getByTestId('public-cart-page')).toBeVisible();

    if (await page.getByTestId('cart-item').count()) {
      await page.getByTestId('checkout-button').click();
      await expect(page.getByTestId('public-checkout-page')).toBeVisible();
    }
  });

  test('customer cannot access admin or pos', async ({ page }) => {
    await login(
      page,
      process.env.E2E_CUSTOMER_EMAIL || process.env.DEMO_CUSTOMER_USERNAME || 'customer1',
      process.env.E2E_CUSTOMER_PASSWORD || process.env.DEMO_CUSTOMER_PASSWORD || '123456',
    );
    await page.goto('/admin');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
    await page.goto('/pos');
    await expect(page.getByTestId('forbidden-page')).toBeVisible();
  });
});
