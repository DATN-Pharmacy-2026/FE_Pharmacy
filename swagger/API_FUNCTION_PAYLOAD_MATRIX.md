# API Function & Payload Matrix (Gateway-First)

Tài liệu này liệt kê API theo **chức năng nghiệp vụ** để FE tích hợp nhanh.

Nguyên tắc:
- FE gọi qua **Gateway**: `${VITE_API_BASE_URL}/api/...`
- Không gọi trực tiếp `identity-service`, `commerce-service`, `operation-service`, ...
- Payload chi tiết đầy đủ xem thêm trong các file `*.openapi.json` tại cùng thư mục.

## 1) Người dùng (Users)

### Danh sách / tìm kiếm user
- `GET /api/users`
- Query: `page`, `limit`, `search`, `status`

### Tạo user
- `POST /api/users`
- Payload chính:
```json
{
  "username": "string (optional, fallback=email)",
  "email": "string",
  "fullName": "string",
  "passwordHash": "string (hoặc password)",
  "password": "string (optional)",
  "phone": "string (optional)",
  "status": "ACTIVE|INACTIVE|LOCKED (optional)",
  "isSystemAdmin": "boolean (optional)",
  "roleCode": "string (optional)",
  "roleIds": ["uuid (optional)"],
  "branchId": "uuid (optional)",
  "warehouseId": "uuid (optional)",
  "isActive": "boolean (optional, compatibility)"
}
```

### Cập nhật user
- `PATCH /api/users/:id`
- Payload chính:
```json
{
  "email": "string (optional)",
  "phone": "string (optional)",
  "fullName": "string (optional)",
  "avatarUrl": "string (optional)",
  "status": "ACTIVE|INACTIVE|LOCKED (optional)",
  "isSystemAdmin": "boolean (optional)",
  "isActive": "boolean (optional, compatibility)"
}
```

### Gán role cho user
- `POST /api/users/:id/roles`
- Payload:
```json
{ "roleIds": ["uuid"], "roleCode": "string" }
```

### Reset mật khẩu user
- `POST /api/users/:id/reset-password`
- Payload:
```json
{ "newPassword": "string (optional)" }
```

---

## 2) Chi nhánh / Kho

## 2.1 Chi nhánh (Branches)
- `GET /api/branches` (query: `page`, `limit`, `search`, `companyId`, `status`, ...)
- `POST /api/branches`
- `PATCH /api/branches/:id`
- `DELETE /api/branches/:id`

Payload create/update chính:
```json
{
  "companyId": "uuid (optional nếu backend fallback)",
  "code": "string",
  "name": "string",
  "address": "string (optional với compatibility)",
  "phone": "string (optional)",
  "email": "string (optional)",
  "province": "string (optional)",
  "district": "string (optional)",
  "ward": "string (optional)",
  "status": "ACTIVE|INACTIVE (optional)",
  "isActive": "boolean (optional, compatibility)"
}
```

## 2.2 Kho (Warehouses)
- `GET /api/warehouses` (query: `page`, `limit`, `search`, `branchId`, ...)
- `POST /api/warehouses`
- `PATCH /api/warehouses/:id`
- `DELETE /api/warehouses/:id`

Payload create/update chính:
```json
{
  "branchId": "uuid (optional)",
  "code": "string",
  "name": "string",
  "type": "CENTRAL|BRANCH|TRANSIT (optional với compatibility)",
  "address": "string (optional)",
  "location": "string (optional, compatibility)",
  "isCentral": "boolean (optional)",
  "status": "ACTIVE|INACTIVE (optional)",
  "isActive": "boolean (optional, compatibility)"
}
```

---

## 3) Tồn kho / Lô hàng / Chuyển kho

## 3.1 Tồn kho (Inventory)
- `GET /api/inventory`
- `GET /api/inventory/:id`
- `GET /api/inventory/product/:productId`
- `GET /api/inventory/warehouse/:warehouseId`
- `GET /api/inventory/low-stock`
- `GET /api/inventory/expiring`

Query phổ biến:
- `branchId`, `warehouseId`, `productId`, `batchId`, `hasAvailableQuantity`, `page`, `limit`

## 3.2 Lô hàng (Batches)
- `GET /api/batches`
- `GET /api/batches/:id`
- `GET /api/batches/product/:productId`
- `POST /api/batches`
- `PATCH /api/batches/:id`
- `DELETE /api/batches/:id`

## 3.3 Chuyển kho (Stock Transfers)
- `GET /api/stock-transfers`
- `GET /api/stock-transfers/:id`
- `POST /api/stock-transfers`
- `POST /api/stock-transfers/:id/approve`
- `POST /api/stock-transfers/:id/ship`
- `POST /api/stock-transfers/:id/receive`
- `POST /api/stock-transfers/:id/cancel`
- `PATCH /api/stock-transfers/:id/status`

---

## 4) Phiếu đề xuất mua / Phiếu nhập kho

## 4.1 Phiếu đề xuất mua (Purchase Orders)
- `GET /api/purchase-orders`
- `GET /api/purchase-orders/:id`
- `POST /api/purchase-orders`
- `PATCH /api/purchase-orders/:id`
- `PATCH /api/purchase-orders/:id/status`
- `DELETE /api/purchase-orders/:id`

## 4.2 Phiếu nhập kho (Goods Receipts)
- `GET /api/goods-receipts`
- `GET /api/goods-receipts/:id`
- `POST /api/goods-receipts`
- `PATCH /api/goods-receipts/:id`
- `PATCH /api/goods-receipts/:id/status`
- `DELETE /api/goods-receipts/:id`
- `POST /api/goods-receipts/:id/post-inventory`

---

## 5) POS

### Tạo đơn POS
- `POST /api/pos-orders`
- Payload đầy đủ (chuẩn):
```json
{
  "branchId": "uuid",
  "storeId": "uuid",
  "posTerminalId": "uuid",
  "posSessionId": "uuid",
  "warehouseId": "uuid",
  "paymentMethod": "CASH|CARD|BANK_TRANSFER|E_WALLET|COD",
  "customerUserId": "uuid (optional)",
  "discountTotal": 0,
  "taxTotal": 0,
  "amountPaid": 0,
  "items": [
    {
      "productId": "uuid",
      "batchId": "uuid (optional)",
      "sku": "string",
      "productNameSnapshot": "string",
      "quantity": 1,
      "unitPrice": 10000,
      "discountAmount": 0
    }
  ]
}
```

Compatibility hiện tại backend có hỗ trợ tự resolve một phần context nếu FE gửi payload rút gọn.

---

## 6) Checkout / Thanh toán online

## 6.1 Checkout
- `POST /api/checkout`
- Payload:
```json
{
  "sessionId": "string (optional nếu đã có header)",
  "cartId": "uuid (optional)",
  "branchId": "uuid (optional)",
  "assignedWarehouseId": "uuid (optional)",
  "customerName": "string",
  "customerPhone": "string",
  "shippingAddress": "string",
  "note": "string (optional)",
  "paymentMethod": "COD|MOCK|VNPAY|MOMO"
}
```

## 6.2 Payment APIs
- `GET /api/payments`
- `GET /api/payments/:id`
- `GET /api/payments/order/:onlineOrderId`
- `PATCH /api/payments/:id/status`

## 6.3 Payment Gateway APIs
- `GET /api/payment-gateways/providers`
- `GET /api/payment-gateways/transactions`
- `GET /api/payment-gateways/transactions/:id`
- `POST /api/payment-gateways/initiate`
- `POST /api/payment-gateways/transactions/:id/sync`
- Callback/return:
  - `GET /api/payment-gateways/vnpay/return`
  - `GET /api/payment-gateways/vnpay/ipn`
  - `GET /api/payment-gateways/momo/return`
  - `POST /api/payment-gateways/momo/ipn`
  - `GET /api/payment-gateways/zalopay/return`
  - `POST /api/payment-gateways/zalopay/callback`

---

## 7) Headers FE nên gửi

Các header thường dùng qua gateway:
- `Authorization: Bearer <access_token>` (với route cần auth)
- `x-request-id: <uuid>`
- `x-session-id: <session-id>` (guest cart/checkout)
- `x-branch-id: <uuid>` (khi có context chi nhánh)
- `x-warehouse-id: <uuid>` (khi có context kho)

---

## 8) Nguồn tham chiếu chi tiết

- `docs/swagger/gateway.openapi.json` (ưu tiên khi tích hợp FE)
- `docs/swagger/identity-service.openapi.json`
- `docs/swagger/commerce-service.openapi.json`
- `docs/swagger/operation-service.openapi.json`
- `docs/swagger/reporting-setting-service.openapi.json`
- `docs/swagger/notification-service.openapi.json`

