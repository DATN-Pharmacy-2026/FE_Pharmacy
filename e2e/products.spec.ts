import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';
import { attachNetworkGuards } from './helpers/network.helper';

test('products page integrates via gateway api', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  await loginAsAdmin(page);

  let requestedProducts = false;
  page.on('request', (req) => {
    if (req.url().includes('/api/products')) {
      requestedProducts = true;
    }
  });

  await page.goto('/products');
  await expect(page.getByTestId('product-list-page')).toBeVisible();
  await expect(page.getByTestId('product-filters')).toBeVisible();

  const tableOrEmpty = page.getByTestId('product-table').or(page.getByText(/no data|empty|khong co/i));
  await expect(tableOrEmpty.first()).toBeVisible();

  expect(requestedProducts).toBeTruthy();
  guard.expectNoViolations();
});

