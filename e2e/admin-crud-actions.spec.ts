import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth.helper';

test('admin CRUD interaction completeness baseline', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/admin/users');
  await expect(page.getByTestId('admin-users-page')).toBeVisible();
  await expect(page.getByTestId('user-table')).toBeVisible();
  await page.getByTestId('user-create-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto('/admin/branches');
  await expect(page.getByTestId('branch-page')).toBeVisible();
  await page.getByTestId('branch-create-button').click();
  await expect(page.getByTestId('branch-create-dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  const branchSelect = page.getByTestId('branch-row-action-select').first();
  if (await branchSelect.count()) {
    await branchSelect.click();
    await expect(page.getByTestId('toast-message').last()).toBeVisible();
  }
  const branchDelete = page.getByTestId('branch-row-action-delete').first();
  if (await branchDelete.count()) {
    await branchDelete.click();
    await expect(page.getByTestId('confirm-dialog')).toBeVisible();
    await page.getByTestId('confirm-dialog-cancel-button').click();
  }

  await page.goto('/admin/warehouses');
  await expect(page.getByTestId('warehouse-page')).toBeVisible();
  await page.getByTestId('warehouse-create-button').click();
  await expect(page.getByTestId('warehouse-create-dialog')).toBeVisible();
  await page.keyboard.press('Escape');

  const warehouseDelete = page.getByTestId('warehouse-row-action-delete').first();
  if (await warehouseDelete.count()) {
    await warehouseDelete.click();
    await expect(page.getByTestId('confirm-dialog')).toBeVisible();
    await page.getByTestId('confirm-dialog-cancel-button').click();
  }
});
