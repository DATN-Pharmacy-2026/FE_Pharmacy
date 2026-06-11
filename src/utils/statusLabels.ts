import i18n from '@/i18n';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Tiền mặt',
  COD: 'Thanh toán khi nhận hàng',
  CASH_ON_DELIVERY: 'Thanh toán khi nhận hàng',
  E_WALLET: 'Ví điện tử',
  EWALLET: 'Ví điện tử',
  MOMO: 'MoMo',
  VNPAY: 'VNPay',
  ZALOPAY: 'ZaloPay',
  BANK_TRANSFER: 'Chuyển khoản',
  TRANSFER: 'Chuyển khoản',
  CREDIT_CARD: 'Thẻ ngân hàng',
};

const PAYMENT_PROVIDER_LABELS: Record<string, string> = {
  MOMO: 'MoMo',
  VNPAY: 'VNPay',
  ZALOPAY: 'ZaloPay',
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PAID: 'Đã thanh toán',
  SUCCESS: 'Đã thanh toán',
  COMPLETED: 'Đã thanh toán',
  PENDING: 'Chờ thanh toán',
  PAYMENT_PENDING: 'Chờ thanh toán',
  PROCESSING: 'Đang xử lý',
  FAILED: 'Thanh toán thất bại',
  CANCELLED: 'Đã hủy',
  CANCELED: 'Đã hủy',
  REFUNDED: 'Đã hoàn tiền',
  REFUND_PENDING: 'Chờ hoàn tiền',
};

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ xử lý',
  CONFIRMED: 'Đã xác nhận',
  PROCESSING: 'Đang xử lý',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  CANCELED: 'Đã hủy',
  FAILED: 'Thất bại',
};

const PRESCRIPTION_STATUS_LABELS: Record<string, string> = {
  NO_PRESCRIPTION_REQUIRED: 'Không yêu cầu đơn thuốc',
  PRESCRIPTION_REQUIRED: 'Yêu cầu đơn thuốc',
  PENDING_REVIEW: 'Chờ duyệt đơn thuốc',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  WAITING_PRESCRIPTION_REVIEW: 'Chờ duyệt đơn thuốc',
  WAITING_PHARMACIST_REVIEW: 'Chờ duyệt đơn thuốc',
  PENDING_PRESCRIPTION_REVIEW: 'Chờ duyệt đơn thuốc',
  UNDER_REVIEW: 'Chờ duyệt đơn thuốc',
};

export const normalizeEnumValue = (value?: string | null): string => {
  if (!value) return '';
  const normalized = String(value).trim();
  if (!normalized) return '';
  if (normalized.toLowerCase().startsWith('status.')) {
    return normalized.slice('status.'.length).toUpperCase();
  }
  return normalized.toUpperCase();
};

export const getStatusLabel = (value?: string | null): string => {
  if (!value) return i18n.t('common:status.UNKNOWN');
  const key = normalizeEnumValue(value);
  const translated = i18n.t(`common:status.${key}`, { defaultValue: '' });
  return translated || i18n.t('common:status.UNKNOWN');
};

export const getStatusBadgeVariant = (value?: string | null): 'success' | 'warning' | 'danger' | 'secondary' => {
  const v = normalizeEnumValue(value);
  if (['COMPLETED', 'PAID', 'DELIVERED', 'ACTIVE', 'IN_STOCK', 'SUCCESS', 'READ', 'APPROVED', 'CONFIRMED'].includes(v)) return 'success';
  if (['PENDING', 'PAYMENT_PENDING', 'PROCESSING', 'SHIPPING', 'LOW_STOCK', 'NEAR_EXPIRY', 'WARNING', 'UNREAD', 'PENDING_REVIEW', 'WAITING_PRESCRIPTION_REVIEW', 'WAITING_PHARMACIST_REVIEW', 'PENDING_PRESCRIPTION_REVIEW', 'UNDER_REVIEW'].includes(v)) return 'warning';
  if (['FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED', 'OUT_OF_STOCK', 'CRITICAL', 'ERROR', 'REJECTED'].includes(v)) return 'danger';
  return 'secondary';
};

export const getStatusBadgeClassName = (value?: string | null): string => {
  const variant = getStatusBadgeVariant(value);
  if (variant === 'success') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (variant === 'warning') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (variant === 'danger') return 'bg-red-50 text-red-700 border border-red-200';
  return 'bg-slate-100 text-slate-700 border border-slate-200';
};

export const formatPaymentProvider = (value?: string | null): string => {
  const provider = normalizeEnumValue(value);
  if (!provider) return '-';
  return PAYMENT_PROVIDER_LABELS[provider] || provider;
};

export const formatPaymentMethod = (value?: string | null, provider?: string | null): string => {
  const method = normalizeEnumValue(value);
  const providerLabel = formatPaymentProvider(provider);
  if (!method) return providerLabel !== '-' ? providerLabel : '-';
  if (method === 'E_WALLET' && providerLabel !== '-') return providerLabel;
  return PAYMENT_METHOD_LABELS[method] || getStatusLabel(method);
};

export const formatPaymentMethodWithProvider = (value?: string | null, provider?: string | null): string => {
  const method = normalizeEnumValue(value);
  const methodLabel = formatPaymentMethod(value, provider);
  const providerLabel = formatPaymentProvider(provider);
  if (!method) return providerLabel !== '-' ? providerLabel : '-';
  if (method === 'E_WALLET' && providerLabel !== '-') return `Ví điện tử / ${providerLabel}`;
  return methodLabel;
};

export const formatPaymentStatus = (
  value?: string | null,
  options?: { method?: string | null },
): string => {
  const status = normalizeEnumValue(value);
  const method = normalizeEnumValue(options?.method);
  if (!status) return '-';
  if ((status === 'PENDING' || status === 'PAYMENT_PENDING') && method === 'COD') return 'Chờ thu tiền';
  return PAYMENT_STATUS_LABELS[status] || getStatusLabel(status);
};

export const formatOrderStatus = (value?: string | null): string => {
  const status = normalizeEnumValue(value);
  if (!status) return '-';
  return ORDER_STATUS_LABELS[status] || getStatusLabel(status);
};

export const formatPrescriptionReviewStatus = (value?: string | null): string => {
  const status = normalizeEnumValue(value || 'NO_PRESCRIPTION_REQUIRED');
  return PRESCRIPTION_STATUS_LABELS[status] || getStatusLabel(status);
};

export const formatFulfillmentSummary = (value?: string | null): string => {
  const address = (value || '').trim();
  if (!address) return '-';
  if (address.toUpperCase().startsWith('PICKUP:')) return 'Nhận tại chi nhánh';
  return 'Giao hàng tận nơi';
};
