# API Route Mapping

All frontend calls use API Gateway (`/api`).

## Identity
- Users list: `GET /users`
- Create user: `POST /users`
- Update user: `PUT /users/:id`
- Toggle user active: `PATCH /users/:id`
- Delete user: `DELETE /users/:id`
- Reset password: `POST /users/:id/reset-password`
- Assign role: `POST /users/:id/roles`
- Roles list (optional): `GET /roles`
- Permissions list (optional): `GET /permissions`

## Operation
- Branches list: `GET /branches`
- Branch create: `POST /branches`
- Branch update: `PUT /branches/:id`
- Branch delete: `DELETE /branches/:id`
- Warehouses list: `GET /warehouses`
- Warehouse create: `POST /warehouses`
- Warehouse update: `PUT /warehouses/:id`
- Warehouse delete: `DELETE /warehouses/:id`

## Unsupported Handling
If an endpoint returns `404` or `405`, UI shows:
- `Chức năng chưa hỗ trợ trong demo.`

## Headers
- `Authorization: Bearer <token>` for authenticated admin/POS calls
- `x-branch-id` from selected branch context
- `x-warehouse-id` from selected warehouse context
