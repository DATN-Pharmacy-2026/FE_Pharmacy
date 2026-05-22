# Pharmacy Management System UI

Frontend for the multi-branch Pharmacy ERP + Ecommerce + POS platform.

## Technology Stack
- **Framework:** ReactJS 18+ (Vite)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Routing:** React Router DOM v6
- **State Management:** React Context + Hooks
- **API Client:** Axios

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Create a `.env` file based on `.env.example`:
   ```bash
   VITE_API_BASE_URL=http://localhost:3000
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```

## Backend Architecture
- **API Gateway:** `http://localhost:3000/api` (All frontend calls must go through here)
- **Internal Services (Do NOT call directly):**
  - Identity Service: `:3001`
  - Commerce Service: `:3002`
  - Operation Service: `:3003`
  - Reporting/Setting Service: `:3004`
  - Notification Service: `:3005`

## Authentication
- **Flow:** Login -> Token Storage (LocalStorage) -> /auth/me to restore session.
- **Seeded Admin:**
  - **Username:** `admin`
  - **Password:** `admin123`
(Note: Ensure backend is seeded with this user)

## Demo UI Notes

- Vietnamese is the default language.
- The header language selector switches visible UI labels between Vietnamese and English and persists the preference in `localStorage`.
- Row actions use Lucide icon buttons with `title` and `aria-label` instead of text links.
- Dropdowns, popovers, menus, and dialogs use solid backgrounds, visible borders, and shadows.
- Missing backend routes show a localized unavailable state instead of mocked success.

## Dashboard Shell
The initial dashboard provides an operational overview of the platform.
- **KPI Metrics:** Loaded through the API Gateway route `GET /api/dashboard/overview`.
- **Context Summary:** Displays the currently selected branch and warehouse status.
- **Quick Actions:** Permission-aware shortcuts to common tasks (POS, Inventory, Reports).
- **Operation Status:** Visual indicators of system connectivity and data availability.
- **Service:** `dashboardService` in `src/services/dashboard/dashboard.service.ts`.
- **Note:** Dashboard uses API Gateway only. It must not call the old `/api/dashboard` route.

### UI Foundation
- **Base UI**: [shadcn/ui](https://ui.shadcn.com/) is used for primitive components (Button, Input, Card, etc.).
- **Common Components**: Reusable, pharmacy-ready components are located in `src/components/common`.
- **Styling**: Tailwind CSS (v4) is the primary styling engine.
- **Icons**: [Lucide React](https://lucide.dev/).

#### Common Components (src/components/common)
- `AppButton`: Wrapper for shadcn Button with loading and icon support.
- `AppInput`: Input with label, error, and helper text.
- `AppSelect`: Dropdown with label and options mapping.
- `AppTable`: Generic data table with loading and empty states.
- `AppCard`: Consistent card container with header/footer slots.
- `AppPageHeader`: Standard header for all pages.
- `AppFilterPanel`: Layout for list filtering.
- `StatusBadge`: Semantic badge mapping for system statuses.

#### Rules for UI Development
1. **Compose, don't invent**: Use `App` components first, then `ui` components.
2. **Tailwind First**: Avoid writing custom CSS in separate files.
3. **No Business Logic in Common**: Common components must remain pure UI wrappers.
4. **No Ant Design**: Do not introduce Ant Design or other heavy UI frameworks.

### API Gateway Architecture
- All frontend calls must go through the **API Gateway** (`http://localhost:3000/api`).
- Do **NOT** call internal services directly (e.g., POS Service on 3001, Inventory on 3002).
- The `api-client.ts` automatically handles:
  - `x-branch-id` and `x-warehouse-id` headers based on `BranchProvider` state.
  - Authentication tokens.
  - Request IDs.

## Branch & Warehouse Context
Most operations (POS, Inventory, Reports) are scoped by the selected branch and warehouse.

- **Storage Keys**:
  - `pharmacy_selected_branch_id`: Currently selected branch ID.
  - `pharmacy_selected_warehouse_id`: Currently selected warehouse ID.
- **Gateway Headers**:
  - `x-branch-id`: Attached to all API requests.
  - `x-warehouse-id`: Attached to all API requests.
- **Context Source**: 
  - Initialized from `user.branchAccess` and `user.warehouseAccess` provided by `auth/me` or login response.
  - UI provides a **BranchWarehouseSelector** in the topbar for switching.
- **Note**: Frontend context is for UX and request scoping only. The backend remains the source of truth for authorization.

## Permission Guards (RBAC)
The frontend implements a UI-level RBAC system to improve user experience. Note that actual authorization is still enforced by backend services.

- **Constants:** `src/constants/permissions.ts` and `src/constants/roles.ts`.
- **Utilities:** `src/utils/permission.ts` provides `canAccess`, `hasRole`, etc.
- **Hook:** `usePermission` for component-level checks.
- **Components:**
  - `<Can>`: Conditionally renders children.
  - `<PermissionGuard>`: Page-level protection (renders Access Denied).
- **System Admin Bypass:** Users with `isSystemAdmin: true` bypass all frontend permission checks.
- **Normalization:** Backend roles/permissions are normalized to string arrays in the `AuthProvider`.

## Product List (Phase 2B — Task 1)

### Route
- **Path:** `/products`
- **Layout:** `MainLayout` (protected — requires authenticated user)
- **Permission:** `product.view` (system admin always has access)

### API
- **Endpoint:** `GET /products` via API Gateway (`http://localhost:3000/api`)
- **Do NOT** call Commerce Service directly (`localhost:3002`)
- **Query params:** `page`, `limit`, `search`, `categoryId`, `brandId`, `status`, `requiresPrescription`, `activeIngredient`, `barcode`, `sku`

### Product Fields (Commerce DB/ERD)
`id`, `categoryId`, `brandId`, `sku`, `barcode`, `name`, `slug`, `description`, `activeIngredient`, `dosageForm`, `strength`, `registrationNumber`, `requiresPrescription`, `unit`, `basePrice`, `status`, `createdAt`, `updatedAt`, `deletedAt`

> **Important:** Inventory quantity is NOT part of the Product entity. It belongs to the Operation service.

### Source Files
```
src/services/catalog/
  catalog.types.ts     ← DB/ERD types
  catalog.service.ts   ← API calls (Gateway only)
  catalog.mock.ts      ← 5 realistic pharmacy products (mock fallback)

src/pages/products/
  ProductsPage.tsx         ← Main page (header, filters, table, pagination)
  components/
    ProductListToolbar.tsx      ← Create + Refresh buttons, total count
    ProductFilters.tsx          ← search, sku, barcode, activeIngredient, status, category, brand, requiresPrescription
    ProductTable.tsx            ← Full column set with AppTable + shadcn
    ProductStatusBadge.tsx      ← ACTIVE / INACTIVE / DRAFT / DISCONTINUED
    ProductPrescriptionBadge.tsx ← Prescription Required / OTC
```

### Mock Fallback
Set `VITE_USE_MOCK_CATALOG=true` in your `.env` to use mock data.  
Default: mock is active until backend is ready.

### i18n Namespace
Use `catalog` namespace: `t('products.title')`, `t('products.fields.sku')`, etc.

### Permissions
- `product.view` — view product list
- `product.create` — show Create button
- `product.update` — show Edit action
- `product.delete` — show Delete action

## Internationalization (i18n)
The project supports multiple languages using `i18next` and `react-i18next`.

- **Supported Languages:**
  - Vietnamese (`vi`) - Default
  - English (`en`)
- **Translation Files:** Located in `src/i18n/locales/[lang]/*.json`.
- **Storage Key:** `pharmacy_language` (persisted in `localStorage`).
- **How to add a new translation key:**
  1. Open the relevant namespace JSON file in both `vi` and `en` folders (e.g., `common.json`).
  2. Add your key-value pair.
  3. Use the `useTranslation` hook in your component:
     ```tsx
     import { useTranslation } from 'react-i18next';
     const { t } = useTranslation(['common']);
     <p>{t('common:your.new.key')}</p>
     ```
- **Rule:** All new UI text should use translation keys.

## Theme Configuration
The project supports Light and Dark modes.

- **Supported Themes:** `light`, `dark`, `system` (Default).
- **Storage Key:** `pharmacy_theme` (persisted in `localStorage`).
- **Implementation:** Uses a custom `ThemeProvider` (`src/providers/ThemeProvider.tsx`) and Tailwind's class-based dark mode (`<html class="dark">`).
- **Rule:** New UI should use theme-safe shadcn/Tailwind classes (e.g., `bg-background`, `text-foreground`, `border-border`) rather than hardcoded colors like `bg-white` or `text-gray-900`.

## Phase 6: i18n + Theme Completion
- Default demo language is Vietnamese (`vi`).
- English labels are available where translation keys already exist.
- Common status/enum labels are centralized in:
  - `src/utils/statusLabels.ts`
- Common formatting and safe error mapping are centralized in:
  - `src/utils/formatters.ts`
  - `src/utils/errorMessages.ts`
  - `src/utils/validationMessages.ts`
- Theme options in UI:
  - `Sáng` (light)
  - `Tối` (dark)
  - `Theo hệ thống` (system)
- Theme preference is persisted in local storage (`pharmacy_theme`).
- Receipt print view always uses print-friendly black text on white background and hides app shell actions.
- POS UI is tuned for readability in both light/dark mode and keeps keyboard-first flow for demo.

## Frontend Security Notes
- Avoid dangerouslySetInnerHTML; render user content as plain text by default.
- Tokens are client-side for demo flow; this is acceptable for thesis/demo but not enterprise-grade.
- Frontend must call backend through API Gateway endpoints.

## Admin CRUD Demo

- Users: `/admin/users`
- Branches: `/admin/branches`
- Warehouses: `/admin/warehouses`
- Row action icons:
  - `eye` = view
  - `pencil` = edit
  - `trash` = delete
  - `check` = select
  - `key` = reset password
- Unsupported action fallback:
  - `Chức năng chưa hỗ trợ trong demo.`

## Route Structure

- Public site: `/`, `/products`, `/products/:id`, `/stores`, `/cart`, `/checkout`
- Admin backoffice: `/admin/*` (dashboard, users, catalog, orders, inventory, reports, notifications, settings)
- POS: `/pos`, `/pos/login`, `/pos/select-branch`, `/pos/sale`, `/pos/receipts/:id`

## Login Redirects

- Admin flow: login then redirect to `/admin/dashboard` (or `redirect` query)
- POS flow: `/pos` resolves to login, then branch resolution (`/pos/select-branch` or `/pos/sale`)


## Frontend Demo Quick Start (Phase 6)

### API Gateway Only
Frontend must call Gateway only:
- `VITE_API_BASE_URL=http://localhost:3000/api`

Do not call internal services directly from browser code.

### Run Frontend
```bash
cd UI-PHARMACY
npm install
cp .env.example .env
npm run dev
```

### Demo Accounts
- Admin: `admin` / `admin123`
- Or configure in `.env` for Playwright:
  - `DEMO_ADMIN_EMAIL` or `DEMO_ADMIN_USERNAME`
  - `DEMO_ADMIN_PASSWORD`

### Main Demo Routes
- `/dashboard`
- `/products`
- `/inventory`
- `/batches`
- `/pos`

## Playwright E2E (Phase 6 Task 6)

### Prerequisites
- Frontend running at `FRONTEND_BASE_URL` (default: `http://localhost:4008`)
- API Gateway running at `API_BASE_URL` (default: `http://localhost:3000`)
- Seeded demo accounts and data

### Required env (example)
```bash
FRONTEND_BASE_URL=http://localhost:4008
API_BASE_URL=http://localhost:3000
DEMO_ADMIN_EMAIL=admin
DEMO_ADMIN_PASSWORD=admin123
DEMO_STAFF_EMAIL=
DEMO_STAFF_PASSWORD=
DEMO_CASHIER_EMAIL=
DEMO_CASHIER_PASSWORD=
```

### Install and run
```bash
npm install
npx playwright install
npm run test:e2e
```

### Run by flow
```bash
npm run test:e2e:commerce
npm run test:e2e:operation
npm run test:e2e:reporting
npm run test:e2e:full-demo
```

### Troubleshooting
- Browser not installed: run `npx playwright install`
- Frontend not running: start `npm run dev`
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
