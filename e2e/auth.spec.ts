import { expect, test } from '@playwright/test';
import { loginAsAdmin, logout } from './helpers/auth';

test('auth flow: login, protected route, logout', async ({ page }) => {
  await loginAsAdmin(page);
  await expect(page.getByTestId('app-sidebar')).toBeVisible();

  await logout(page);

  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});
