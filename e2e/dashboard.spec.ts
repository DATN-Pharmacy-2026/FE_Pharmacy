import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';
import { attachNetworkGuards } from './helpers/network.helper';

test('dashboard renders with layout components', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  await loginAsAdmin(page);

  await expect(page.getByTestId('dashboard-page')).toBeVisible();
  await expect(page.getByTestId('app-sidebar')).toBeVisible();
  await expect(page.getByTestId('app-header')).toBeVisible();
  await expect(page.getByTestId('branch-switcher')).toBeVisible();
  await expect(page.getByTestId('warehouse-switcher')).toBeVisible();

  guard.expectNoViolations();
});

