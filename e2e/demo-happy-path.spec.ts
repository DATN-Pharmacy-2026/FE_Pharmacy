import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';

test('demo happy path: login -> dashboard -> products -> inventory -> reports -> notifications', async ({ page }) => {
  await loginAsAdmin(page);
  await expect(page.getByTestId('app-header')).toBeVisible();

  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByTestId('dashboard-page')).toBeVisible();

  await page.getByTestId('nav-products').click();
  await expect(page.getByTestId('product-list-page')).toBeVisible();

  await page.getByTestId('nav-inventory').click();
  await expect(page.getByTestId('inventory-page')).toBeVisible();

  await page.getByTestId('nav-reports').click();
  await expect(page.getByTestId('reports-page')).toBeVisible();

  await page.getByTestId('nav-notifications').click();
  await expect(page.getByTestId('notification-page')).toBeVisible();
});

