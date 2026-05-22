import { expect, Locator, Page } from '@playwright/test';

export async function waitForAppReady(page: Page) {
  await expect(page.getByTestId('app-header')).toBeVisible();
}

export async function expectForbidden(page: Page) {
  await expect(page.getByTestId('forbidden-page')).toBeVisible();
}

export async function expectPublicLayout(page: Page) {
  await expect(page.getByTestId('public-layout')).toBeVisible();
}

export async function expectAdminLayout(page: Page) {
  await expect(page.getByTestId('admin-layout')).toBeVisible();
}

export async function expectPosLayout(page: Page) {
  await expect(page.getByTestId('pos-layout')).toBeVisible();
}

export async function goNav(page: Page, navTestId: string, expectedPageTestId: string) {
  await page.getByTestId(navTestId).click();
  await expect(page.getByTestId(expectedPageTestId)).toBeVisible();
}

export async function safeClickIfVisible(locator: Locator): Promise<boolean> {
  if (await locator.count()) {
    await locator.first().click();
    return true;
  }
  return false;
}

export async function expectAnyVisible(candidates: Locator[]) {
  for (const locator of candidates) {
    if (await locator.count()) {
      await expect(locator.first()).toBeVisible();
      return;
    }
  }
  throw new Error('None of expected locators is visible.');
}
