import { expect, test } from '@playwright/test';
import { loginAsMockPaymentCustomer } from './helpers/auth';

test.use({ trace: 'off' });

test('fixture C completes COD checkout and receives a new empty cart', async ({ page }) => {
  await loginAsMockPaymentCustomer(page, 'mock.checkout');
  const currentCart = page.waitForResponse((res) =>
    res.request().method() === 'GET' && new URL(res.url()).pathname.endsWith('/carts/current'),
  );
  await page.goto('/checkout');
  const before = await (await currentCart).json();
  const cart = before.data ?? before;
  expect(cart.id).toBe('10000000-0000-4000-8000-000000000003');
  expect(cart.items).toHaveLength(1);
  await expect(page.getByText('Sản phẩm demo C', { exact: true })).toBeVisible();
  await page.getByText('Nhận tại chi nhánh', { exact: true }).click();
  await page.getByPlaceholder('Tên khách hàng').fill('Khách Demo C');
  await page.getByPlaceholder('Số điện thoại').fill('0000000000');

  const submitted = page.waitForResponse((res) =>
    res.request().method() === 'POST' && new URL(res.url()).pathname.endsWith('/checkout'),
  );
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  const response = await submitted;
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON()).toMatchObject({ paymentMethod: 'COD' });
  const payload = await response.json();
  const result = payload.data ?? payload;
  expect(result.order).toMatchObject({ status: 'PENDING', paymentStatus: 'PENDING' });
  expect(Number(result.order.grandTotal)).toBe(42000);
  await expect(page).toHaveURL(new RegExp(`/checkout/success/${result.order.orderNo}$`));
  await expect(page.getByText('Đặt hàng thành công', { exact: true })).toBeVisible();
  const detail = page.waitForResponse((res) => res.request().method() === 'GET' &&
    new URL(res.url()).pathname.endsWith(`/orders/${result.order.id}`));
  await page.getByRole('link', { name: 'Xem đơn hàng' }).click();
  await expect(page).toHaveURL(new RegExp(`/my-orders/${result.order.id}$`));
  const detailPayload = await (await detail).json();
  expect(detailPayload.data ?? detailPayload).toMatchObject({
    id: result.order.id, status: 'PENDING', paymentStatus: 'PENDING',
    payments: [expect.objectContaining({ method: 'COD', status: 'PENDING' })],
  });
  await expect(page.getByRole('button', { name: /^Mô phỏng/ })).toHaveCount(0);

  const replacement = page.waitForResponse((res) =>
    res.request().method() === 'GET' && new URL(res.url()).pathname.endsWith('/carts/current'),
  );
  await page.goto('/cart');
  const replacementPayload = await (await replacement).json();
  const newCart = replacementPayload.data ?? replacementPayload;
  expect(newCart.id).toBe(result.cart.id);
  expect(newCart.id).not.toBe(cart.id);
  expect(newCart.items).toHaveLength(0);
});
