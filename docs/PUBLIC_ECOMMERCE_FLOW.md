# Public Ecommerce Flow (R6)

## Public routes
- `/`
- `/products`
- `/products/:id`
- `/stores`
- `/cart`
- `/checkout`
- `/my-orders`
- `/my-orders/:id`

## Product browsing
- Product list is public and uses customer-facing test IDs (`public-*`).
- Search/filter runs through existing catalog APIs via Gateway.
- Admin management actions are hidden on public routes.

## Cart behavior
- Cart uses commerce cart APIs via Gateway (`/carts/*`) with session header.
- Supports quantity update, remove item, clear cart, and total display.
- Empty and unsupported states are handled explicitly.

## Checkout behavior
- Checkout page shows customer inputs, cart summary, payment selector, and submit action.
- Order creation uses backend checkout API; frontend does not fake success states.
- If backend returns `paymentUrl`, frontend shows `checkout-payment-link`.
- Frontend does not mark gateway payments as paid.

## My orders behavior
- `/my-orders` and `/my-orders/:id` require authentication.
- Public order list/detail use customer test IDs:
  - `public-my-orders-page`
  - `public-order-list`
  - `public-order-item`
  - `public-order-detail-page`

## Payment behavior
- Supports COD/MOCK/sandbox options when backend supports.
- Payment status is always sourced from backend response.

## Known limitations
- Gateway/provider payment callbacks are backend-dependent.
- Store availability can be unavailable when public branch API is not exposed.
- Shipping/delivery logic remains demo-level unless backend has full flow.

## Demo account
- Customer: `customer1` / `123456` (or env overrides in e2e).

## Demo flow
1. Open `/products`, choose product, add to cart.
2. Open `/cart`, adjust quantity.
3. Open `/checkout`, submit COD/MOCK order.
4. Open `/my-orders`, verify order list/detail and payment status.
