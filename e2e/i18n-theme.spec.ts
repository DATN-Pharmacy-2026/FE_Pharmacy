import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';
import { attachNetworkGuards } from './helpers/network.helper';

test('language switch, branch labels, action icons, and gateway-only calls', async ({ page }) => {
  const guard = attachNetworkGuards(page);
  const notFoundUrls: string[] = [];
  page.on('response', (response) => {
    if (response.status() === 404 && response.url().includes('/api/dashboard')) {
      notFoundUrls.push(response.url());
    }
  });

  await page.addInitScript(() => localStorage.setItem('pharmacy_language', 'vi'));
  await loginAsAdmin(page);

  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  expect(notFoundUrls.filter((url) => url.includes('/api/dashboard') && !url.includes('/api/dashboard/overview'))).toEqual([]);

  await page.goto('/branches');
  await expect(page.getByTestId('branch-page')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Chi nhánh' })).toBeVisible();
  await expect(page.getByTestId('branch-create-button')).toContainText('Tạo chi nhánh');

  await page.getByTestId('language-select').click();
  await page.getByTestId('language-option-en').click();
  await expect(page.getByRole('heading', { name: 'Branches' })).toBeVisible();
  await expect(page.getByTestId('branch-create-button')).toContainText('Create branch');
  await expect(page.getByTestId('nav-products')).toContainText('Products');
  await expect(page.getByTestId('nav-branches')).toContainText('Branches');
  await expect(page.getByTestId('nav-inventory')).toContainText('Inventory');

  await page.getByTestId('language-select').click();
  await page.getByTestId('language-option-vi').click();
  await expect(page.getByRole('heading', { name: 'Chi nhánh' })).toBeVisible();
  await expect(page.getByTestId('branch-create-button')).toContainText('Tạo chi nhánh');

  await expect(page.getByTestId('row-action-edit').first()).toBeVisible();
  await expect(page.getByTestId('row-action-delete').first()).toBeVisible();
  await expect(page.getByTestId('row-action-select').first()).toBeVisible();
  await expect(page.getByText(/^Sửa$/)).toHaveCount(0);
  await expect(page.getByText(/^Xóa$/)).toHaveCount(0);
  await expect(page.getByText(/^Chọn$/)).toHaveCount(0);

  guard.expectNoViolations();
});
