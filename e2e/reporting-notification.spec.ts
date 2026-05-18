import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';
import { expectCleanUnavailableState } from './helpers/assertions';

test('report and notification flow', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/reports');
  await expect(page.getByTestId('reports-page')).toBeVisible();
  await expect(page.getByTestId('report-table').or(page.getByText(/khong co report jobs|không có report jobs/i))).toBeVisible();

  const processBtn = page.getByTestId('report-process-button');
  if (await processBtn.count()) {
    await processBtn.first().click();
  }

  await page.goto('/report-exports');
  await expect(page.getByTestId('report-export-page')).toBeVisible();
  if (await page.getByText(/chua ho tro trong demo/i).count()) {
    await expectCleanUnavailableState(page);
  } else {
    await expect(page.getByTestId('report-export-table').or(page.getByText(/khong co export|không có export/i))).toBeVisible();
  }

  await page.goto('/notifications');
  await expect(page.getByTestId('notification-page')).toBeVisible();
  await expect(page.getByTestId('notification-list').or(page.getByText(/khong co thong bao|không có thông báo/i))).toBeVisible();

  const markRead = page.getByTestId('notification-mark-read-button');
  if (await markRead.count()) {
    await markRead.first().click();
  }

  const markAll = page.getByTestId('notification-mark-all-read-button');
  if (await markAll.count()) {
    await markAll.first().click();
    if (await page.getByTestId('confirm-dialog').count()) {
      await page.getByTestId('confirm-dialog-confirm-button').click();
    }
  }

  await page.goto('/notification-preferences');
  await expect(page.getByTestId('notification-preferences-page')).toBeVisible();
  if (await page.getByText(/chua ho tro trong demo/i).count()) await expectCleanUnavailableState(page);

  await page.goto('/notification-templates');
  await expect(page.getByTestId('notification-templates-page')).toBeVisible();
  if (await page.getByText(/chua ho tro trong demo/i).count()) await expectCleanUnavailableState(page);
});
