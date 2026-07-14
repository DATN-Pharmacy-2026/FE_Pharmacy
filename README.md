# PharmacyPlus UI

Frontend của hệ thống quản lý nhà thuốc đa chi nhánh, bao gồm ERP, ecommerce và POS.

## Tổng quan
Ứng dụng được xây dựng bằng React + Vite, tập trung vào:
- giao diện thương mại và quản trị
- multi-branch / multi-warehouse context
- API gateway integration
- trạng thái người dùng và RBAC cơ bản
- i18n tiếng Việt/tiếng Anh

## Công nghệ chính
- React 19
- Vite
- TypeScript
- Tailwind CSS v4
- React Router DOM v7
- Axios
- i18next + react-i18next
- Playwright

## Yêu cầu
- Node.js 20+
- npm
- Backend gateway sẵn sàng tại `http://localhost:3000`

## Cài đặt nhanh
1. Cài đặt phụ thuộc:
   ```bash
   npm install
   ```

2. Sao chép cấu hình môi trường:
   ```bash
   cp .env.example .env
   ```

3. Chỉnh sửa giá trị trong `.env` nếu cần.

> Không bao gồm thông tin nhạy cảm trong kho mã. Mọi khóa và mật khẩu phải được cấu hình cục bộ.

## Chạy ứng dụng
- Khởi động development server:
  ```bash
  npm run dev
  ```

- Xây dựng production:
  ```bash
  npm run build
  ```

- Xem bản build cục bộ:
  ```bash
  npm run preview
  ```

## Kiểm thử
- Chạy Playwright E2E:
  ```bash
  npm run test:e2e
  ```

- Chạy Playwright E2E giao diện:
  ```bash
  npm run test:e2e:ui
  ```

- Chạy nhóm kiểm thử demo:
  ```bash
  npm run test:e2e:demo
  ```

## Cấu trúc chính
- `src/` — mã nguồn React
- `src/pages/` — các trang
- `src/components/` — component dùng chung
- `src/services/` — client API và logic giao tiếp
- `src/i18n/` — cấu hình dịch
- `public/` — tài nguyên tĩnh
- `e2e/` — kiểm thử Playwright

## Kiến trúc tích hợp
- Frontend gọi API qua API Gateway: `http://localhost:3000/api`
- Không truy cập trực tiếp internal services như `:3001`, `:3002`, `:3003`, `:3004`, `:3005`
- `api-client.ts` xử lý token, headers `x-branch-id`, `x-warehouse-id` và request id

## Lệnh hữu ích
- Kiểm tra lint:
  ```bash
  npm run lint
  ```

- Kiểm tra type:
  ```bash
  npm run type-check
  ```

- Deploy Vercel preview:
  ```bash
  npm run vercel:preview
  ```

- Deploy Vercel production:
  ```bash
  npm run vercel:prod
  ```

## Ghi chú
- `.env.example` chứa mẫu cấu hình môi trường.
- Không commit file `.env` hoặc bất kỳ khóa bí mật nào.
- Frontend chỉ nên chạy trên môi trường phát triển cục bộ và kết nối tới backend đã cấu hình.

- Gateway not running: start backend gateway at port `3000`
- Login fails: verify seeded account/password
- Missing data: run seed scripts again
- Timeout/element not found: check service readiness and route permissions
- Payment redirect: E2E only verifies COD/MOCK or payment URL visibility, not real provider redirect
- `/reports`
- `/notifications`
- `/audit-logs`
- `/settings`

### Playwright
```bash
npm run test:e2e
```

Added happy-path specs:
- `e2e/auth.spec.ts`
- `e2e/commerce.spec.ts`
- `e2e/operation-pos.spec.ts`
- `e2e/reporting-notification.spec.ts`
- `e2e/full-demo.spec.ts`

### Demo Notes
- If backend route is missing, UI shows `Chua ho tro trong demo` state.
- Payment UI does not mark paid from return URL only.
- Notification/report flows are demo-safe and do not require real SMTP/payment providers.

## Commerce FE Completion

### Commerce Routes
- `/products`
- `/products/:id`
- `/categories`
- `/brands`
- `/cart`
- `/checkout`
- `/orders`
- `/orders/:id`
- `/payments`
- `/reviews` (demo placeholder if backend not available)
- `/coupons` (demo placeholder if backend not available)

### Commerce API Rules
- Frontend calls API Gateway only through `VITE_API_BASE_URL`.
- Recommended env: `VITE_API_BASE_URL=http://localhost:3000`.
- Client auto-normalizes to `/api` path.
- Payment status is displayed from backend data only; frontend does not self-mark PAID.

### Commerce E2E
```bash
npm run test:e2e -- e2e/commerce.spec.ts
```

## Operation FE Completion

### Operation Routes
- `/branches`
- `/warehouses`
- `/inventory`
- `/batches`
- `/purchase-orders`
- `/purchase-orders/:id`
- `/goods-receipts`
- `/goods-receipts/:id`
- `/stock-transfers`
- `/stock-transfers/:id`
- `/fefo`
- `/pos`
- `/receipts`
- `/receipts/:id`
- `/store-verify`
- `/barcode-verify`

### Branch/Warehouse Context
- Context is selected from topbar (`branch-selector`, `warehouse-selector`).
- Requests attach `x-branch-id` and `x-warehouse-id` via shared API client.

### POS + FEFO Demo Notes
- POS submit always goes through backend `pos-orders` endpoint; frontend does not mutate stock directly.
- FEFO screen is for allocation/check flow; insufficient stock is shown clearly.
- If specific endpoints are unavailable, UI shows `Chua ho tro trong demo` state.

### Receipt Print
- Receipt detail provides `print-receipt-button` and print area (`receipt-print-area`).
- Sidebar/header/actions are hidden in print mode.

### Operation E2E
```bash
npm run test:e2e -- e2e/operation-pos.spec.ts
```

## Reporting / Notification FE Completion

### Reporting Routes
- `/dashboard`
- `/reports`
- `/reports/:id`
- `/report-exports`
- `/audit-logs`
- `/settings`

### Notification Routes
- `/notifications`
- `/notification-preferences`
- `/notification-templates`

### Behavior Notes
- Dashboard KPI uses real backend response only. If empty, UI shows `Chua co du lieu KPI`.
- Report/export, audit logs, settings, notifications all use paginated APIs via Gateway.
- Notification center supports unread count and mark-read actions; polling fallback is used (no hard dependency on WebSocket).
- Sensitive keys in audit/settings are masked in UI.

### Reporting/Notification E2E
```bash
npm run test:e2e -- e2e/reporting-notification.spec.ts
```
