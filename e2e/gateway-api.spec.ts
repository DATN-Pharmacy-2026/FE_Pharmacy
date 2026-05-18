import { expect, test } from '@playwright/test';
import { TEST_DATA } from './helpers/test-data';

test('gateway api smoke through api gateway', async ({ request }) => {
  const health = await request.get(`${TEST_DATA.baseApiUrl}/health`);
  expect(health.status()).toBeLessThan(500);

  const loginRes = await request.post(`${TEST_DATA.baseApiUrl}/auth/login`, {
    data: { username: TEST_DATA.adminUsername, password: TEST_DATA.adminPassword },
  });
  expect(loginRes.ok()).toBeTruthy();
  expect(loginRes.url()).not.toContain('/api/api/');

  const loginJson = await loginRes.json();
  const token = loginJson?.data?.accessToken ?? loginJson?.accessToken;
  expect(token).toBeTruthy();

  const headers = { Authorization: `Bearer ${token}` };

  const meRes = await request.get(`${TEST_DATA.baseApiUrl}/auth/me`, { headers });
  expect(meRes.status()).toBeLessThan(500);

  for (const path of ['/products', '/categories', '/brands', '/branches', '/warehouses']) {
    const res = await request.get(`${TEST_DATA.baseApiUrl}${path}`, { headers });
    expect(res.status(), `Failed for ${path}`).toBeLessThan(500);
  }
});

