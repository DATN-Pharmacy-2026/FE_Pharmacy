import type { PosOrderListItem, PosPaymentListItem, PosReceiptSummary } from '@services/operation/operation.types';

const shortenId = (value?: string) => {
  const text = String(value ?? '').trim();
  return text ? text.slice(0, 8) : '-';
};

const toUpper = (value?: string | null) => String(value ?? '').trim().toUpperCase();

export const getPosPaymentMethodLabel = (value?: string | null) => {
  const labels: Record<string, string> = {
    CASH: 'Tiền mặt',
    COD: 'Thanh toán khi nhận hàng',
    MOMO: 'MoMo',
    VNPAY: 'VNPay',
    ZALOPAY: 'ZaloPay',
    MOCK: 'Mô phỏng',
  };
  return labels[toUpper(value)] || '-';
};

export const getPosPaymentStatusLabel = (value?: string | null) => {
  const labels: Record<string, string> = {
    PAID: 'Đã thanh toán',
    PENDING: 'Đang chờ',
    PAYMENT_PENDING: 'Đang chờ',
    UNPAID: 'Chưa thanh toán',
    FAILED: 'Thất bại',
    REFUNDED: 'Đã hoàn tiền',
    REFUND_PENDING: 'Chờ hoàn tiền',
    CANCELLED: 'Đã hủy',
  };
  return labels[toUpper(value)] || '-';
};

export const getPosOrderStatusLabel = (value?: string | null) => {
  const labels: Record<string, string> = {
    PENDING: 'Chờ xử lý',
    CONFIRMED: 'Đã xác nhận',
    PROCESSING: 'Đang xử lý',
    COMPLETED: 'Hoàn tất',
    CANCELLED: 'Đã hủy',
  };
  return labels[toUpper(value)] || '-';
};

export const getPosReceiptId = (item?: PosOrderListItem | PosPaymentListItem | null) =>
  item?.receiptId || item?.receipt?.id || item?.posOrder?.receiptId || item?.posOrder?.receipt?.id;

export const getPosDisplayCode = (item?: PosOrderListItem | PosPaymentListItem | null) => {
  const receipt = item?.receipt;
  return (
    receipt?.code ||
    receipt?.receiptCode ||
    receipt?.receiptNo ||
    item?.receiptCode ||
    item?.orderNo ||
    item?.orderCode ||
    item?.posCode ||
    item?.posOrder?.orderNo ||
    item?.posOrder?.orderCode ||
    shortenId(item?.id)
  );
};

export const getPosCustomerLabel = (item?: PosOrderListItem | PosPaymentListItem | null) =>
  item?.customerName || item?.posOrder?.customerName || 'Khách lẻ';

export const getPosCashierLabel = (item?: PosOrderListItem | PosPaymentListItem | null) => {
  if (item?.cashierName) return item.cashierName;
  if (item?.posOrder?.cashierName) return item.posOrder.cashierName;
  if (item?.cashierUserId) return shortenId(item.cashierUserId);
  if (item?.posOrder?.cashierUserId) return shortenId(item.posOrder.cashierUserId);
  return '-';
};

export const getPosPrimaryPayment = (item?: PosOrderListItem | PosPaymentListItem | null) =>
  item?.payments?.[0] || item?.posOrder?.payments?.[0];

export const getPosPaymentMethodValue = (item?: PosOrderListItem | PosPaymentListItem | null) => {
  const payment = getPosPrimaryPayment(item);
  return (
    item?.paymentMethod ||
    item?.method ||
    payment?.paymentMethod ||
    payment?.method ||
    item?.posOrder?.paymentMethod
  );
};

export const getPosPaymentStatusValue = (item?: PosOrderListItem | PosPaymentListItem | null) => {
  const payment = getPosPrimaryPayment(item);
  return (
    item?.paymentStatus ||
    item?.status ||
    payment?.paymentStatus ||
    payment?.status ||
    item?.posOrder?.paymentStatus ||
    item?.posOrder?.status
  );
};

export const getPosAmountValue = (item?: PosOrderListItem | PosPaymentListItem | null) =>
  Number(
    item?.amount ??
      item?.totalAmount ??
      item?.grandTotal ??
      item?.receipt?.amount ??
      item?.receipt?.totalAmount ??
      item?.receipt?.grandTotal ??
      item?.posOrder?.totalAmount ??
      item?.posOrder?.grandTotal ??
      0,
  );

export const getPosCreatedAt = (item?: PosOrderListItem | PosPaymentListItem | null) =>
  item?.createdAt ||
  item?.updatedAt ||
  item?.paidAt ||
  item?.receipt?.createdAt ||
  item?.receipt?.issuedAt ||
  item?.posOrder?.createdAt ||
  item?.posOrder?.updatedAt;

export const isCashPayment = (item?: PosOrderListItem | PosPaymentListItem | null) =>
  toUpper(getPosPaymentMethodValue(item)) === 'CASH';

export const toPosReceiptSummary = (receipt?: PosReceiptSummary | null): PosReceiptSummary | undefined =>
  receipt || undefined;
