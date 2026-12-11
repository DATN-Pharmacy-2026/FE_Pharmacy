import { expect, test, type Page, type Response } from '@playwright/test';
import { loginAsMockPaymentCustomer } from './helpers/auth';

const fixtures = {
  a: { id: '10000000-0000-4000-8000-000000000001', formattedAmount: /125[.\s]000/, amount: '125000.00' },
  b: { id: '10000000-0000-4000-8000-000000000002', formattedAmount: /80[.\s]000/, amount: '80000.00' },
};
const success = (page: Page) => page.getByRole('button', { name: 'Mô phỏng thành công' });
const failure = (page: Page) => page.getByRole('button', { name: 'Mô phỏng thất bại' });
const status = (page: Page) => page.getByTestId('public-payment-status');

test.use({ trace: 'off' });

async function openFixture(page: Page, buyer: keyof typeof fixtures) {
  const fixture = fixtures[buyer];
  await loginAsMockPaymentCustomer(page, `mock.buyer.${buyer}`);
  await page.goto(`/my-orders/${fixture.id}`);
  await expect(page.getByText('Thanh toán mô phỏng', { exact: true })).toBeVisible();
  await expect(page.getByText(fixture.formattedAmount).first()).toBeVisible();
  await expect(status(page)).toHaveText('Chưa thanh toán');
  await expect(success(page)).toBeVisible();
  await expect(failure(page)).toBeVisible();
}

function orderDetail(response: Response, id: string) {
  return response.request().method() === 'GET' && new URL(response.url()).pathname.endsWith(`/orders/${id}`);
}

async function expectPaidAfterReload(page: Page, id: string) {
  const response = page.waitForResponse((res) => orderDetail(res, id));
  await page.reload();
  const detail = await response;
  expect(detail.ok()).toBe(true);
  const body = await detail.json();
  expect(body.data ?? body).toMatchObject({
    id, paymentStatus: 'PAID', status: 'PENDING', fulfillmentStatus: 'UNFULFILLED',
    payments: [expect.objectContaining({ status: 'PAID' })],
  });
  await expect(status(page)).toHaveText('Đã thanh toán');
  await expect(success(page)).toHaveCount(0);
  await expect(failure(page)).toHaveCount(0);
}

test('B pays successfully and reads the persisted result after reload', async ({ page }) => {
  const { id, amount } = fixtures.b;
  await openFixture(page, 'b');
  const attempt = page.waitForResponse(`**/payments/orders/${id}/mock-attempts`);
  await success(page).click();
  const response = await attempt;
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data ?? body).toMatchObject({ orderId: id, amount, outcome: 'PAID', paymentStatus: 'PAID' });
  await expect(status(page)).toHaveText('Đã thanh toán');
  await expectPaidAfterReload(page, id);
});

test('A retries after decline and reads the paid order when the success response is lost', async ({ page }) => {
  const { id, amount } = fixtures.a;
  await openFixture(page, 'a');
  const attemptPath = `**/payments/orders/${id}/mock-attempts`;
  const decline = page.waitForResponse(attemptPath);
  await failure(page).click();
  const response = await decline;
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.data ?? body).toMatchObject({
    orderId: id, amount, outcome: 'DECLINED', paymentStatus: 'PENDING', transactionNo: null, paidAt: null,
  });
  await expect(page.getByRole('status')).toContainText('Bạn có thể thử lại');
  await expect(status(page)).toHaveText('Chưa thanh toán');
  await page.reload();
  await expect(status(page)).toHaveText('Chưa thanh toán');

  await page.route(attemptPath, async (route) => {
    const accepted = await route.fetch();
    expect(accepted.status()).toBe(200);
    const body = await accepted.json();
    expect(body.data ?? body).toMatchObject({ orderId: id, amount, outcome: 'PAID' });
    await route.abort('timedout');
  }, { times: 1 });
  await success(page).click();
  await expect(status(page)).toHaveText('Đã thanh toán');
  await expectPaidAfterReload(page, id);
});
