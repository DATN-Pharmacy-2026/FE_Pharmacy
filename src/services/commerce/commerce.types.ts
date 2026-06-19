import type { PaginatedResponse, Product } from '@services/catalog/catalog.types';

export interface CartItem {
  id: string;
  productId: string;
  sku?: string;
  productName?: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
  product?: Product;
}

export interface Cart {
  id: string;
  userId?: string;
  status?: string;
  items: CartItem[];
  totalAmount?: number;
}

export interface CheckoutPayload {
  cartId?: string;
  branchId?: string;
  paymentMethod: string;
  couponCode?: string;
  customerName?: string;
  customerPhone?: string;
  shippingAddress?: string;
  note?: string;
  clientRequestId?: string;
}

export interface CheckoutOrderSummary {
  id?: string;
  orderNo?: string;
  status?: string;
  paymentStatus?: string;
  fulfillmentStatus?: string;
  grandTotal?: number | string;
  paymentMethod?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  note?: string | null;
  createdAt?: string;
  updatedAt?: string;
  items?: OrderItem[];
}

export interface CheckoutResult {
  id?: string;
  orderId?: string;
  orderNo?: string;
  orderCode?: string;
  paymentUrl?: string;
  status?: string;
  totalAmount?: number;
  createdAt?: string;
  message?: string;
  order?: CheckoutOrderSummary;
  payment?: Payment | null;
  cart?: {
    id?: string;
  } | null;
}

export interface NormalizedCheckoutSuccess {
  order?: CheckoutOrderSummary | null;
  orderId?: string;
  orderNo?: string;
  message?: string;
  status?: string;
  totalAmount?: number;
  createdAt?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName?: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
}

export interface Order {
  id: string;
  code?: string;
  orderNo?: string;
  status: string;
  channel?: string;
  prescriptionReviewStatus?: string;
  paymentStatus?: string;
  fulfillmentStatus?: string;
  paymentMethod?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: string;
  note?: string | null;
  totalAmount?: number;
  createdAt?: string;
  updatedAt?: string;
  items?: OrderItem[];
}

export interface OrderQuery {
  page?: number;
  limit?: number;
  status?: string;
  channel?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  prescriptionReviewStatus?: string;
  requiresPrescriptionApproval?: boolean;
  q?: string;
  branchId?: string;
  warehouseId?: string;
  assignedWarehouseId?: string;
  date?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface Payment {
  id: string;
  orderId?: string;
  orderCode?: string | null;
  paymentCode?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  status?: string;
  method?: string;
  provider?: string;
  amount?: number;
  paidAt?: string;
  createdAt?: string;
}

export interface CancelOrderPayload {
  reason?: string;
}

export interface Coupon {
  id: string;
  code: string;
  name?: string;
  isActive?: boolean;
  status?: string;
  discountType?: string;
  discountValue?: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  startsAt?: string;
  endsAt?: string;
}

export interface Review {
  id: string;
  productId: string;
  rating: number;
  title?: string;
  content?: string;
  status?: string;
  createdAt?: string;
}

export type PaginatedOrders = PaginatedResponse<Order>;
export type PaginatedPayments = PaginatedResponse<Payment>;
export type PaginatedCoupons = PaginatedResponse<Coupon>;
export type PaginatedReviews = PaginatedResponse<Review>;
