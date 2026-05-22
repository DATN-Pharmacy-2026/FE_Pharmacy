export const TEST_DATA = {
  baseApiUrl:
    process.env.API_BASE_URL ||
    process.env.PLAYWRIGHT_API_BASE_URL ||
    'http://localhost:3000/api',
  adminUsername:
    process.env.DEMO_ADMIN_EMAIL ||
    process.env.DEMO_ADMIN_USERNAME ||
    process.env.PLAYWRIGHT_ADMIN_USERNAME ||
    'admin',
  adminPassword:
    process.env.DEMO_ADMIN_PASSWORD ||
    process.env.PLAYWRIGHT_ADMIN_PASSWORD ||
    'admin123',
};
