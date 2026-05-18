import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';
import { attachNetworkGuards } from './helpers/network.helper';

test('operation happy path: inventory and pos pages render', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  await loginAsAdmin(page);

  await page.goto('/inventory');
  await expect(page.getByTestId('inventory-page')).toBeVisible();
  await expect(page.getByTestId('inventory-table')).toBeVisible();

  await page.goto('/pos');
  await expect(page.getByTestId('pos-page')).toBeVisible();
  await expect(page.getByTestId('pos-screen')).toBeVisible();

  guard.expectNoViolations();
});

