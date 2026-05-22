# FE Demo Guide

## Prerequisites
- Backend Gateway running at `http://localhost:3000`
- Frontend env: `VITE_API_BASE_URL=http://localhost:3000/api`
- Seeded demo user available

## Setup
```bash
cd UI-PHARMACY
npm install
cp .env.example .env
npm run dev
```

## E2E
```bash
npm run test:e2e
npm run test:e2e:commerce
npm run test:e2e:operation
npm run test:e2e:reporting
npm run test:e2e:full-demo
```

### E2E Accounts and Env
- `FRONTEND_BASE_URL=http://localhost:4008`
- `API_BASE_URL=http://localhost:3000`
- `DEMO_ADMIN_EMAIL` or `DEMO_ADMIN_USERNAME`
- `DEMO_ADMIN_PASSWORD`
- Optional: `DEMO_STAFF_EMAIL`, `DEMO_STAFF_PASSWORD`, `DEMO_CASHIER_EMAIL`, `DEMO_CASHIER_PASSWORD`

### Notes
- Tests use API Gateway only.
- Payment E2E validates COD/MOCK and payment URL visibility only (no real provider redirect).
- Optional backend modules assert clean `chua ho tro trong demo` state instead of fake success.

## 10-15 Minute Thesis Flow
1. Login as admin on `/login`.
2. Show dashboard on `/dashboard`.
3. Open product list `/products`, search and open detail.
4. Explain cart/checkout route (`/cart`, `/checkout`) and payment status waiting behavior.
5. Open inventory `/inventory` and batch expiry `/batches`.
6. Open POS `/pos`, show product search and submit action.
7. Open receipt print view `/receipts/demo`, click print button.
8. Open reports `/reports`, show create/process/export actions.
9. Open notifications `/notifications`, mark as read.
10. Open audit logs `/audit-logs`.
11. Open settings `/settings`, show save action.
12. Mention security basics:
- protected routes
- validation errors handled cleanly
- XSS rendered as text (no unsafe HTML rendering)

## Admin CRUD Focus

- Users page: `/admin/users`
- Branch page: `/admin/branches`
- Warehouse page: `/admin/warehouses`
- Actions always provide response:
  - open dialog
  - navigate
  - API call
  - or toast: `Chức năng chưa hỗ trợ trong demo.`

## Routing Restructure

- Public: `/`, `/products`, `/products/:id`, `/stores`, `/cart`, `/checkout`
- Admin: `/admin/dashboard`, `/admin/users`, `/admin/products`, `/admin/inventory`, `/admin/reports`, ...
- POS: `/pos/login`, `/pos/select-branch`, `/pos/sale`, `/pos/receipts/:id`

POS branch behavior:
- One assigned branch: auto select then go `/pos/sale`
- Multiple branches: choose at `/pos/select-branch`
- No branch: show blocked message

## Troubleshooting
- If login fails: verify Gateway + identity service and seed account.
- If page shows placeholder: backend route is not yet exposed in this demo scope.
- If e2e fails at auth: set `DEMO_ADMIN_USERNAME`/`DEMO_ADMIN_PASSWORD` in `.env`.
