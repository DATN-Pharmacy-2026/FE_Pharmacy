import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';

test('public home renders without admin sidebar', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('public-home-page')).toBeVisible();
  await expect(page.getByTestId('admin-sidebar')).toHaveCount(0);
  await page.getByTestId('public-cart-link').click();
  await expect(page).toHaveURL(/\/cart/);
});

test('admin routes render admin layout', async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto('/admin/dashboard');
  await expect(page.getByTestId('admin-layout')).toBeVisible();
  await expect(page.getByTestId('admin-sidebar')).toBeVisible();
});

test('pos route resolves to login or sale', async ({ page }) => {
  await page.goto('/pos');
  await expect(page).toHaveURL(/\/pos\/login|\/login/);
});
