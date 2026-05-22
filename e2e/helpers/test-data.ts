export const TEST_DATA = {
  baseUrl: process.env.FRONTEND_BASE_URL || 'http://localhost:5173',
  baseApiUrl: process.env.API_BASE_URL || 'http://localhost:3000/api',
  seededProductQuery: process.env.E2E_SEEDED_PRODUCT_QUERY || 'Para',
  adminUsername: process.env.E2E_ADMIN_EMAIL || process.env.DEMO_ADMIN_EMAIL || 'admin',
  adminPassword: process.env.E2E_ADMIN_PASSWORD || process.env.DEMO_ADMIN_PASSWORD || 'admin123',
  cashierUsername: process.env.E2E_CASHIER_EMAIL || process.env.DEMO_CASHIER_EMAIL || 'cashier.branch1',
  cashierPassword: process.env.E2E_CASHIER_PASSWORD || process.env.DEMO_CASHIER_PASSWORD || '123456',
  customerUsername: process.env.E2E_CUSTOMER_EMAIL || process.env.DEMO_CUSTOMER_EMAIL || 'customer1',
  customerPassword: process.env.E2E_CUSTOMER_PASSWORD || process.env.DEMO_CUSTOMER_PASSWORD || '123456',
};
