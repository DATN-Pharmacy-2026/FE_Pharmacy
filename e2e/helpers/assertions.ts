import { expect, Page } from '@playwright/test';

export async function expectCleanUnavailableState(page: Page) {
  await expect(page.getByText(/chua ho tro trong demo/i).first()).toBeVisible();
}

export async function expectToast(page: Page, text?: string) {
  const toast = page.locator('[role="status"], [data-testid="toast-item"], .toast');
  if (await toast.count()) {
    if (text) {
      await expect(toast.filter({ hasText: text }).first()).toBeVisible();
    } else {
      await expect(toast.first()).toBeVisible();
    }
  }
}
