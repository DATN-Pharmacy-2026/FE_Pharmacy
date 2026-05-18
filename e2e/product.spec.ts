import { expect, test } from '@playwright/test';
import { loginAsAdmin } from './helpers/auth';
import { expectCleanUnavailableState } from './helpers/assertions';

const seededQuery = process.env.DEMO_PRODUCT_QUERY || 'para';

test('product flow: list, search, detail, categories, brands', async ({ page }) => {
  await loginAsAdmin(page);

  await page.goto('/products');
  await expect(page.getByTestId('product-list-page')).toBeVisible();

  const search = page.getByTestId('product-search-input');
  if (await search.count()) {
    await search.fill(seededQuery);
  }

  const table = page.getByTestId('product-table');
  const cards = page.getByTestId('product-card');
  if (await table.count()) await expect(table).toBeVisible();
  else await expect(cards.first().or(page.getByText(/khong co|không có/i).first())).toBeVisible();

  const detailLinks = page.getByRole('link', { name: /chi tiet|xem chi tiet|detail|xem/i });
  if (await detailLinks.count()) {
    await detailLinks.first().click();
    await expect(page.getByTestId('product-detail-page')).toBeVisible();
    await expect(page.getByTestId('product-detail-name')).toBeVisible();
    await expect(page.getByTestId('product-detail-price')).toBeVisible();
    await expect(page.getByTestId('product-detail-sku')).toBeVisible();
  }

  await page.goto('/categories');
  await expect(page.getByTestId('category-page')).toBeVisible();
  if (await page.getByTestId('category-table').count()) {
    await expect(page.getByTestId('category-table')).toBeVisible();
  } else {
    await expectCleanUnavailableState(page);
  }

  await page.goto('/brands');
  await expect(page.getByTestId('brand-page')).toBeVisible();
  if (await page.getByTestId('brand-table').count()) {
    await expect(page.getByTestId('brand-table')).toBeVisible();
  } else {
    await expectCleanUnavailableState(page);
  }
});
