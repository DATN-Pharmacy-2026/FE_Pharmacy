import { expect, Locator, Page } from '@playwright/test';

export async function waitForAppReady(page: Page) {
  await expect(page.getByTestId('app-header')).toBeVisible();
  await expect(page.getByTestId('app-sidebar')).toBeVisible();
}

export async function goNav(page: Page, navTestId: string, expectedPageTestId: string) {
  await page.getByTestId(navTestId).click();
  await expect(page.getByTestId(expectedPageTestId)).toBeVisible();
}

export async function selectBranch(page: Page, index = 0) {
  const branch = page.getByTestId('branch-selector');
  if (await branch.count()) {
    await branch.first().click();
    const options = page.getByRole('option');
    if (await options.count()) {
      await options.nth(index).click();
    }
  }
}

export async function selectWarehouse(page: Page, index = 0) {
  const wh = page.getByTestId('warehouse-selector');
  if (await wh.count()) {
    await wh.first().click();
    const options = page.getByRole('option');
    if (await options.count()) {
      await options.nth(index).click();
    }
  }
}

export async function searchInTable(page: Page, query: string) {
  const input = page.getByTestId('table-search-input');
  if (await input.count()) {
    await input.first().fill(query);
  }
}

export async function resetFilters(page: Page) {
  const reset = page.getByTestId('table-reset-filters-button');
  if (await reset.count()) {
    await reset.first().click();
  }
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
