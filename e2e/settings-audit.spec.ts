import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';
import { expectCleanUnavailableState } from './helpers/assertions';

test('settings and audit flow', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/settings');
  await expect(page.getByTestId('settings-page')).toBeVisible();
  if (await page.getByText(/chua ho tro trong demo/i).count()) {
    await expectCleanUnavailableState(page);
  } else {
    await expect(page.getByTestId('settings-table').or(page.getByText(/khong co settings|không có settings/i))).toBeVisible();
  }

  await page.goto('/audit-logs');
  await expect(page.getByTestId('audit-log-page')).toBeVisible();
  if (await page.getByText(/chua ho tro trong demo/i).count()) {
    await expectCleanUnavailableState(page);
  } else {
    await expect(page.getByTestId('audit-log-table').or(page.getByText(/khong co audit logs|không có audit logs/i))).toBeVisible();

    const detailBtn = page.getByTestId('audit-log-detail-button');
    if (await detailBtn.count()) {
      await detailBtn.first().click();
      await expect(page.getByTestId('audit-log-detail-drawer')).toBeVisible();
    }
  }
});
