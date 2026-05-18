import { expect, test } from '@playwright/test';
import { loginAsAdmin, logout } from './helpers/auth';

test('full demo happy path', async ({ page }) => {
  await loginAsAdmin(page);

  const clickNavIfVisible = async (navTestId: string) => {
    const nav = page.getByTestId(navTestId);
    if (await nav.count()) {
      await nav.click();
      await expect(page).not.toHaveURL(/\/login/);
    }
  };

  await clickNavIfVisible('nav-dashboard');
  await clickNavIfVisible('nav-products');
  await clickNavIfVisible('nav-inventory');
  await clickNavIfVisible('nav-pos');
  await clickNavIfVisible('nav-reports');
  await clickNavIfVisible('nav-notifications');
  await clickNavIfVisible('nav-audit-logs');

  await logout(page);
  await expect(page).toHaveURL(/\/login/);
});
