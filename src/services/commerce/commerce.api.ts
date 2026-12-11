import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapPaginatedResponse, unwrapResponse } from '@services/api/response-normalizer';
import { storage } from '@utils/storage';
import type { Product, PaginatedResponse } from '@services/catalog/catalog.types';
import type {
  CancelOrderPayload,
  Cart,
  CartItem,
  CheckoutPayload,
  CheckoutResult,
  NormalizedCheckoutSuccess,
  Coupon,
  Order,
  OrderQuery,
  PaginatedCoupons,
  PaginatedOrders,
  PaginatedPayments,
  PaginatedReviews,
  Payment,
  Review,
} from './commerce.types';

const FALLBACK_PAGE_LIMIT = 20;
const CART_SESSION_KEY = 'pharmacy_cart_session_id';
const fallbackSessionId = () => `web-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;

export const getCartSessionId = () => {
  let sessionId = localStorage.getItem(CART_SESSION_KEY);
  if (!sessionId) {
    const canUseRandomUuid =
      typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function';
    sessionId = canUseRandomUuid ? `web-${globalThis.crypto.randomUUID()}` : fallbackSessionId();
    localStorage.setItem(CART_SESSION_KEY, sessionId);
  }
  return sessionId;
};

const cartRequestConfig = () => ({
  params: { sessionId: getCartSessionId() },
  headers: {
    'x-session-id': getCartSessionId(),
    'x-cart-mode': storage.getAccessToken() ? 'customer' : 'guest',
  },
});

const asPaginated = <T>(items: T[]): PaginatedResponse<T> => ({
  items,
  meta: { page: 1, limit: FALLBACK_PAGE_LIMIT, total: items.length, totalPages: 1 },
});

const normalizeCartItem = (item: any): CartItem => {
  const unitPrice = Number(item.unitPrice ?? 0);
  return {
    ...item,
    unitPrice,
    sku: item.sku ?? item.product?.sku,
    productName: item.productName ?? item.product?.name,
    lineTotal: item.lineTotal ?? unitPrice * Number(item.quantity ?? 0),
  };
};

const normalizeCart = (cart: Cart): Cart => ({
  ...cart,
  items: (cart.items ?? []).map(normalizeCartItem),
  totalAmount:
    cart.totalAmount ??
    (cart as any).totals?.subtotal ??
    (cart.items ?? []).reduce(
      (sum, item) => sum + Number(item.unitPrice ?? 0) * Number(item.quantity ?? 0),
      0,
    ),
});

const normalizeOrder = (order: any): Order => ({
  ...order,
  orderNo: order.orderNo ?? order.code,
  code: order.code ?? order.orderNo,
  channel: order.channel ?? order.orderType ?? order.source,
  prescriptionReviewStatus: order.prescriptionReviewStatus ?? order.prescriptionStatus,
  totalAmount: Number(order.totalAmount ?? order.grandTotal ?? 0),
  paymentMethod:
    order.paymentMethod ??
    order.paymentSummary?.provider ??
    order.paymentSummary?.method ??
    order.payments?.[0]?.provider ??
    order.payments?.[0]?.method,
  items: (order.items ?? []).map((item: any) => ({
    ...item,
    productName: item.productName ?? item.productNameSnapshot,
    lineTotal: Number(item.lineTotal ?? item.totalAmount ?? 0),
    unitPrice: Number(item.unitPrice ?? 0),
  })),
});

const normalizePayment = (payment: any): Payment => ({
  ...payment,
  orderId: payment.orderId ?? payment.onlineOrderId,
  orderCode: payment.orderCode ?? null,
  paymentCode: payment.paymentCode ?? payment.transactionNo ?? payment.orderCode ?? null,
  amount: Number(payment.amount ?? 0),
  paidAt: payment.paidAt,
});

const PENDING_PRESCRIPTION_REVIEW_STATUSES = new Set([
  'WAITING_PRESCRIPTION_REVIEW',
  'WAITING_PHARMACIST_REVIEW',
  'PENDING_PRESCRIPTION_REVIEW',
  'PENDING_REVIEW',
  'UNDER_REVIEW',
]);

const requiresPrescriptionApproval = (value?: string | null) => {
  const status = (value || '').toUpperCase();
  if (!status) return false;
  if (status === 'NO_PRESCRIPTION_REQUIRED') return false;
  if (status === 'APPROVED' || status === 'REJECTED') return false;
  return PENDING_PRESCRIPTION_REVIEW_STATUSES.has(status) || status.includes('PENDING');
};

export const normalizeCheckoutResponse = (payload: any): NormalizedCheckoutSuccess | null => {
  const responseStatus = Number(payload?.response?.status ?? 0);
  if (responseStatus >= 400) {
    return null;
  }

  const responsePayload = payload?.response?.data;
  const nestedData = payload?.data;
  const responseNestedData = responsePayload?.data;
  const order =
    payload?.order ??
    nestedData?.order ??
    responsePayload?.order ??
    responseNestedData?.order ??
    null;

  const orderId =
    payload?.orderId ??
    payload?.id ??
    nestedData?.orderId ??
    nestedData?.id ??
    responsePayload?.orderId ??
    responsePayload?.id ??
    responseNestedData?.orderId ??
    responseNestedData?.id ??
    order?.id;

  const orderNo =
    payload?.orderNo ??
    payload?.orderCode ??
    nestedData?.orderNo ??
    nestedData?.orderCode ??
    responsePayload?.orderNo ??
    responsePayload?.orderCode ??
    responseNestedData?.orderNo ??
    responseNestedData?.orderCode ??
    order?.orderNo ??
    order?.code;

  if (!orderId && !orderNo) {
    return null;
  }

  return {
    order,
    orderId,
    orderNo,
    message:
      payload?.message ??
      nestedData?.message ??
      responsePayload?.message ??
      responseNestedData?.message,
    status:
      payload?.status ??
      nestedData?.status ??
      responsePayload?.status ??
      responseNestedData?.status ??
      order?.status,
    totalAmount:
      Number(
        payload?.totalAmount ??
          nestedData?.totalAmount ??
          responsePayload?.totalAmount ??
          responseNestedData?.totalAmount ??
          order?.grandTotal ??
          order?.totalAmount ??
          0,
      ) || 0,
    createdAt:
      payload?.createdAt ??
      nestedData?.createdAt ??
      responsePayload?.createdAt ??
      responseNestedData?.createdAt ??
      order?.createdAt,
  };
};

export const productApi = {
  async list(params?: Record<string, unknown>) {
    const res = await apiClient.get(API_ENDPOINTS.commerce.products, { params });
    return unwrapPaginatedResponse<Product>(res.data);
  },
};

export const categoryApi = {
  async list(params?: Record<string, unknown>) {
    const res = await apiClient.get(API_ENDPOINTS.commerce.categories, { params });
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? asPaginated(payload) : unwrapPaginatedResponse(payload);
  },
};

export const brandApi = {
  async list(params?: Record<string, unknown>) {
    const res = await apiClient.get(API_ENDPOINTS.commerce.brands, { params });
    const payload = unwrapResponse<any>(res.data);
    return Array.isArray(payload) ? asPaginated(payload) : unwrapPaginatedResponse(payload);
  },
};

export const cartApi = {
  async getCurrent(): Promise<Cart> {
    const res = await apiClient.get(`${API_ENDPOINTS.commerce.carts}/current`, cartRequestConfig());
    return normalizeCart(unwrapResponse<Cart>(res.data));
  },
  async addItem(productId: string, quantity = 1): Promise<Cart> {
    const res = await apiClient.post(
      `${API_ENDPOINTS.commerce.carts}/items`,
      { productId, quantity },
      cartRequestConfig(),
    );
    return normalizeCart(unwrapResponse<Cart>(res.data));
  },
  async updateItem(itemId: string, quantity: number): Promise<Cart> {
    const res = await apiClient.patch(
      `${API_ENDPOINTS.commerce.carts}/items/${itemId}`,
      { quantity },
      cartRequestConfig(),
    );
    return normalizeCart(unwrapResponse<Cart>(res.data));
  },
  async removeItem(itemId: string): Promise<Cart> {
    const res = await apiClient.delete(`${API_ENDPOINTS.commerce.carts}/items/${itemId}`, cartRequestConfig());
    return normalizeCart(unwrapResponse<Cart>(res.data));
  },
  async clear(): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.commerce.carts}/current`, cartRequestConfig());
  },
};

export const checkoutApi = {
  async submit(payload: CheckoutPayload): Promise<CheckoutResult> {
    const res = await apiClient.post(
      API_ENDPOINTS.commerce.checkout,
      {
        cartId: payload.cartId,
        sessionId: getCartSessionId(),
        branchId: payload.branchId,
        customerName: payload.customerName ?? 'Demo Customer',
        customerPhone: payload.customerPhone ?? '0900000000',
        shippingAddress: payload.shippingAddress ?? 'Demo shipping address',
        couponCode: payload.couponCode,
        note: payload.note,
        clientRequestId: payload.clientRequestId,
        paymentMethod: payload.paymentMethod,
      },
      { headers: { 'x-session-id': getCartSessionId() } },
    );
    const result = unwrapResponse<any>(res.data);
    const normalized = normalizeCheckoutResponse(result);
    const order = normalized?.order ?? result.order ?? {};
    return {
      ...result,
      id: normalized?.orderId ?? result.id ?? order.id,
      orderId: normalized?.orderId ?? result.orderId ?? order.id,
      orderNo: normalized?.orderNo ?? result.orderNo ?? order.orderNo ?? order.code,
      orderCode:
        normalized?.orderNo ??
        result.orderCode ??
        result.orderNo ??
        result.code ??
        order.orderNo ??
        order.code,
      status: normalized?.status ?? result.status ?? order.status,
      totalAmount:
        normalized?.totalAmount ??
        Number(result.totalAmount ?? order.grandTotal ?? order.totalAmount ?? 0),
      createdAt: normalized?.createdAt ?? result.createdAt ?? order.createdAt,
      message: normalized?.message ?? result.message,
      order,
    };
  },
};

export const orderApi = {
  async list(query: OrderQuery): Promise<PaginatedOrders> {
    const res = await apiClient.get(API_ENDPOINTS.commerce.orders, { params: query });
    const payload = unwrapPaginatedResponse<any>(res.data);
    return { ...payload, items: payload.items.map(normalizeOrder) };
  },
  async count(query: OrderQuery = {}): Promise<number> {
    const res = await apiClient.get(API_ENDPOINTS.commerce.orders, { params: { ...query, page: 1, limit: 1 } });
    const payload = unwrapPaginatedResponse<any>(res.data);
    return payload.meta.total;
  },
  async countPending(query: OrderQuery = {}): Promise<number> {
    const res = await apiClient.get(API_ENDPOINTS.commerce.orders, { params: { ...query, status: 'PENDING', page: 1, limit: 1 } });
    const payload = unwrapPaginatedResponse<any>(res.data);
    return payload.meta.total;
  },
  async countPrescriptionApprovalPending(query: OrderQuery = {}): Promise<number> {
    const pageSize = 100;
    const firstRes = await apiClient.get(API_ENDPOINTS.commerce.orders, {
      params: { ...query, status: 'PENDING', page: 1, limit: pageSize },
    });
    const firstPayload = unwrapPaginatedResponse<any>(firstRes.data);
    let total = firstPayload.items.filter((item: any) => requiresPrescriptionApproval(item.prescriptionReviewStatus ?? item.prescriptionStatus)).length;

    if (firstPayload.meta.totalPages > 1) {
      const nextPages = await Promise.all(
        Array.from({ length: firstPayload.meta.totalPages - 1 }, (_, index) =>
          apiClient.get(API_ENDPOINTS.commerce.orders, {
            params: { ...query, status: 'PENDING', page: index + 2, limit: pageSize },
          }),
        ),
      );

      for (const response of nextPages) {
        const payload = unwrapPaginatedResponse<any>(response.data);
        total += payload.items.filter((item: any) => requiresPrescriptionApproval(item.prescriptionReviewStatus ?? item.prescriptionStatus)).length;
      }
    }

    return total;
  },
  async listMy(query: OrderQuery): Promise<PaginatedOrders> {
    const res = await apiClient.get(`${API_ENDPOINTS.commerce.orders}/my`, { params: query });
    const payload = unwrapPaginatedResponse<any>(res.data);
    return { ...payload, items: payload.items.map(normalizeOrder) };
  },
  async detail(id: string): Promise<Order> {
    const res = await apiClient.get(`${API_ENDPOINTS.commerce.orders}/${id}`);
    return normalizeOrder(unwrapResponse<any>(res.data));
  },
  async detailByOrderNo(orderNo: string): Promise<Order> {
    const res = await apiClient.get(`${API_ENDPOINTS.commerce.orders}/order-no/${encodeURIComponent(orderNo)}`);
    return normalizeOrder(unwrapResponse<any>(res.data));
  },
  async cancel(id: string, payload?: CancelOrderPayload): Promise<Order> {
    const res = await apiClient.patch(`${API_ENDPOINTS.commerce.orders}/${id}/cancel`, payload || {});
    return normalizeOrder(unwrapResponse<any>(res.data));
  },
  async updateStatus(
    id: string,
    payload: { status?: string; paymentStatus?: string; fulfillmentStatus?: string },
  ): Promise<Order> {
    const res = await apiClient.patch(`${API_ENDPOINTS.commerce.orders}/${id}/status`, payload);
    return normalizeOrder(unwrapResponse<any>(res.data));
  },
};

export type MockPaymentScenario = 'SUCCESS' | 'FAILURE';

interface MockPaymentAttempt {
  orderId: string;
  paymentId: string;
  outcome: 'PAID' | 'DECLINED';
  paymentStatus: 'PAID' | 'PENDING';
  amount: string;
  currency: 'VND';
  transactionNo: string | null;
  paidAt: string | null;
}

export const paymentApi = {
  mockAttempt: async (orderId: string, scenario: MockPaymentScenario) => {
    const res = await apiClient.post(
      `${API_ENDPOINTS.commerce.payments}/orders/${orderId}/mock-attempts`,
      { scenario },
    );
    return unwrapResponse<MockPaymentAttempt>(res.data);
  },
  async list(params: { page?: number; limit?: number; status?: string; method?: string; provider?: string; q?: string; branchId?: string; dateFrom?: string; dateTo?: string }): Promise<PaginatedPayments> {
    const res = await apiClient.get(API_ENDPOINTS.commerce.payments, { params });
    const payload = unwrapPaginatedResponse<any>(res.data);
    return { ...payload, items: payload.items.map(normalizePayment) };
  },
  async listByOrder(orderId: string): Promise<Payment[]> {
    const res = await apiClient.get(`${API_ENDPOINTS.commerce.payments}/order/${orderId}`);
    const payload = unwrapResponse<any>(res.data);
    const items = Array.isArray(payload) ? payload : payload?.items || [];
    return items.map(normalizePayment);
  },
  async detail(id: string): Promise<Payment> {
    const res = await apiClient.get(`${API_ENDPOINTS.commerce.payments}/${id}`);
    return normalizePayment(unwrapResponse<any>(res.data));
  },
};

export const reviewApi = {
  async list(params: { page?: number; limit?: number; productId?: string }): Promise<PaginatedReviews> {
    const res = await apiClient.get(API_ENDPOINTS.commerce.reviews, { params });
    return unwrapPaginatedResponse<Review>(res.data);
  },
};

export const couponApi = {
  async list(params: { page?: number; limit?: number; q?: string }): Promise<PaginatedCoupons> {
    const res = await apiClient.get(API_ENDPOINTS.commerce.coupons, { params });
    return unwrapPaginatedResponse<Coupon>(res.data);
  },
  async validate(code: string, orderAmount: number): Promise<{ valid: boolean; message?: string; discountAmount?: number }> {
    const res = await apiClient.post(`${API_ENDPOINTS.commerce.coupons}/validate`, { code, orderAmount });
    return unwrapResponse(res.data);
  },
};
