# E2E Integration Guide

## Prerequisites
- PostgreSQL/Docker stack running
- Backend migrations/seeds completed
- Running services:
  - Gateway: `http://localhost:3000`
  - Identity: `http://localhost:3001`
  - Commerce: `http://localhost:3002`
  - Operation: `http://localhost:3003`
- Frontend dev server: `http://localhost:4008`

## Environment
Set in shell before running tests:

```bash
export PLAYWRIGHT_BASE_URL=http://localhost:4008
export PLAYWRIGHT_API_BASE_URL=http://localhost:3000/api
export PLAYWRIGHT_ADMIN_USERNAME=admin
export PLAYWRIGHT_ADMIN_PASSWORD=admin123
```

## Commands

```bash
npm run test:e2e
npm run test:e2e:ui
npm run test:e2e:headed
npm run test:e2e:debug
npm run test:e2e:report
```

## What tests cover
- Gateway API smoke via Playwright request client
- Auth UI flow
- Dashboard layout rendering
- Branch/Warehouse context persistence and header forwarding
- Product page API integration
- Network guard:
  - fail on `/api/api`
  - fail on direct calls to `localhost:3001..3005`

## Troubleshooting
- `/api/api` seen in requests: duplicated API prefix in FE endpoint or gateway rewrite.
- Gateway 404: proxy route mismatch in gateway contracts.
- Service 404: controller/global prefix mismatch in downstream service.
- 401 on login/me: seed or credentials issue.
- Empty branch/warehouse selectors: missing access/seed data.
- FE must run on `http://localhost:4008`.
