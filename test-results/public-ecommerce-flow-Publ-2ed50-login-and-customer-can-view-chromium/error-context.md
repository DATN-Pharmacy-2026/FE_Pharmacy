# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: public-ecommerce-flow.spec.ts >> Public ecommerce flow R6 >> my orders requires login and customer can view
- Location: e2e\public-ecommerce-flow.spec.ts:52:3

# Error details

```
Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:4008/my-orders
Call log:
  - navigating to "http://localhost:4008/my-orders", waiting until "load"

```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | 
  3  | async function login(page: any, username: string, password: string) {
  4  |   await page.goto('/login');
  5  |   await expect(page.getByTestId('login-page')).toBeVisible();
  6  |   await page.getByTestId('login-email-input').fill(username);
  7  |   await page.getByTestId('login-password-input').fill(password);
  8  |   await page.getByTestId('login-submit-button').click();
  9  |   await page.waitForURL((url: URL) => !url.pathname.includes('/login'));
  10 | }
  11 | 
  12 | test.describe('Public ecommerce flow R6', () => {
  13 |   test('public browsing and product detail', async ({ page }) => {
  14 |     await page.goto('/');
  15 |     await expect(page.getByTestId('public-home-page')).toBeVisible();
  16 |     await expect(page.getByTestId('public-layout')).toBeVisible();
  17 |     await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
  18 |     await expect(page.getByTestId('pos-layout')).toHaveCount(0);
  19 | 
  20 |     await page.goto('/products');
  21 |     await expect(page.getByTestId('public-product-list-page')).toBeVisible();
  22 |     await expect(page.getByTestId('public-product-search-input')).toBeVisible();
  23 | 
  24 |     const detailLink = page.getByTestId('public-product-detail-link').first();
  25 |     if (await detailLink.count()) {
  26 |       await detailLink.click();
  27 |       await expect(page.getByTestId('public-product-detail-page')).toBeVisible();
  28 |       await expect(page.getByTestId('public-product-name')).toBeVisible();
  29 |       await expect(page.getByTestId('public-product-price')).toBeVisible();
  30 |     }
  31 |   });
  32 | 
  33 |   test('cart and checkout flow', async ({ page }) => {
  34 |     await page.goto('/products');
  35 |     const addButton = page.getByTestId('public-add-to-cart-button').first();
  36 |     if (await addButton.count()) {
  37 |       await addButton.click();
  38 |     }
  39 | 
  40 |     await page.goto('/cart');
  41 |     await expect(page.getByTestId('public-cart-page')).toBeVisible();
  42 | 
  43 |     if (await page.getByTestId('cart-item').count()) {
  44 |       await page.getByTestId('checkout-button').click();
  45 |       await expect(page.getByTestId('public-checkout-page')).toBeVisible();
  46 |       await page.getByTestId('checkout-payment-method-select').selectOption('COD');
  47 |       await page.getByTestId('checkout-submit-button').click();
  48 |       await expect(page.getByTestId('checkout-success-message').or(page.getByTestId('checkout-error-message'))).toBeVisible();
  49 |     }
  50 |   });
  51 | 
  52 |   test('my orders requires login and customer can view', async ({ page }) => {
> 53 |     await page.goto('/my-orders');
     |                ^ Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:4008/my-orders
  54 |     await expect(page).toHaveURL(/\/login\?redirect=/);
  55 | 
  56 |     await login(
  57 |       page,
  58 |       process.env.DEMO_CUSTOMER_USERNAME || 'customer1',
  59 |       process.env.DEMO_CUSTOMER_PASSWORD || '123456',
  60 |     );
  61 |     await page.goto('/my-orders');
  62 |     await expect(page.getByTestId('public-my-orders-page')).toBeVisible();
  63 |   });
  64 | 
  65 |   test('customer cannot access admin or pos', async ({ page }) => {
  66 |     await login(
  67 |       page,
  68 |       process.env.DEMO_CUSTOMER_USERNAME || 'customer1',
  69 |       process.env.DEMO_CUSTOMER_PASSWORD || '123456',
  70 |     );
  71 |     await page.goto('/admin');
  72 |     await expect(page.getByTestId('forbidden-page')).toBeVisible();
  73 |     await page.goto('/pos');
  74 |     await expect(page.getByTestId('forbidden-page')).toBeVisible();
  75 |   });
  76 | });
  77 | 
```