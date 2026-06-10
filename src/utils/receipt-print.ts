import type { ReceiptPrintData, ReceiptPrintItem, ReceiptPrintPayment } from '@services/operation/operation.types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const padTwo = (value: number) => String(value).padStart(2, '0');

const formatYmd = (value?: string | Date | null) => {
  if (!value) return '00000000';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '00000000';
  return `${date.getFullYear()}${padTwo(date.getMonth() + 1)}${padTwo(date.getDate())}`;
};

const normalizeText = (value?: string | null, fallback = 'Chưa cập nhật') => {
  const text = String(value ?? '').trim();
  return text || fallback;
};

const isReadableCode = (value?: string | null) => {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !UUID_PATTERN.test(trimmed);
};

export const getReceiptDisplayCode = (data: ReceiptPrintData) => {
  const receipt = data.receipt;
  const candidates = [receipt.receiptNo, receipt.code, receipt.posOrder?.orderNo];
  const readableCandidate = candidates.find((candidate) => isReadableCode(candidate));
  if (readableCandidate) return readableCandidate.trim();

  const suffixSource = receipt.receiptNo || receipt.code || receipt.posOrder?.orderNo || receipt.id;
  const suffix = String(suffixSource ?? '0000').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase().padEnd(4, '0');
  return `HD-${formatYmd(receipt.issuedAt || receipt.createdAt)}-${suffix}`;
};

export const getReceiptOrderCode = (data: ReceiptPrintData) => {
  const receipt = data.receipt;
  const candidates = [receipt.posOrder?.orderNo, receipt.code, receipt.receiptNo];
  const readableCandidate = candidates.find((candidate) => isReadableCode(candidate));
  return readableCandidate?.trim() || getReceiptDisplayCode(data);
};

export const getReceiptPartyName = (data: ReceiptPrintData) =>
  normalizeText(data.store?.name || data.branch?.name, 'PHARMAPLUS');

export const getReceiptPartyAddress = (data: ReceiptPrintData) =>
  normalizeText(data.store?.address || data.branch?.address, 'Đang cập nhật');

export const getReceiptPartyPhone = (data: ReceiptPrintData) =>
  normalizeText(data.store?.phone || data.branch?.phone, 'Đang cập nhật');

export const getReceiptPartyEmail = (data: ReceiptPrintData) =>
  normalizeText(data.branch?.email, 'Đang cập nhật');

export const getReceiptCashier = (data: ReceiptPrintData) =>
  normalizeText(data.receipt.cashierName, 'Nhân viên POS');

export const getReceiptCustomerName = (data: ReceiptPrintData) =>
  normalizeText(data.receipt.posOrder?.customerName, 'Khách lẻ');

export const getReceiptCustomerPhone = (data: ReceiptPrintData) =>
  normalizeText(data.receipt.posOrder?.customerPhone, 'Chưa cung cấp');

export const getReceiptTimestamp = (data: ReceiptPrintData) =>
  data.receipt.issuedAt || data.receipt.createdAt || undefined;

export const getReceiptTitle = () => 'HÓA ĐƠN BÁN HÀNG';

export const getReceiptNote = (data: ReceiptPrintData) =>
  normalizeText(data.receipt.posOrder?.note, 'Cảm ơn quý khách đã mua hàng tại nhà thuốc.');

export const formatReceiptUnit = (item: ReceiptPrintItem) =>
  normalizeText(item.unit || item.unitName || item.uom, 'sp');

export const formatReceiptItemName = (item: ReceiptPrintItem) =>
  normalizeText(item.productName || item.productNameSnapshot || item.sku || item.productId, 'Sản phẩm');

export const formatReceiptItemTotal = (item: ReceiptPrintItem) => {
  const quantity = Number(item.quantity ?? 0);
  const unitPrice = Number(item.unitPrice ?? 0);
  const discountAmount = Number(item.discountAmount ?? 0);
  const totalAmount = item.totalAmount ?? item.lineTotal;
  if (typeof totalAmount === 'number') return totalAmount;
  return Math.max(quantity * unitPrice - discountAmount, 0);
};

export const formatReceiptItemUnitPrice = (item: ReceiptPrintItem) => Number(item.unitPrice ?? 0);

export const getReceiptPaymentLabel = (method?: string | null) => {
  const normalized = String(method ?? '').trim().toUpperCase();
  if (!normalized) return 'Chưa xác định';
  const labels: Record<string, string> = {
    CASH: 'Tiền mặt',
    CARD: 'Thẻ',
    BANK_TRANSFER: 'Chuyển khoản',
    TRANSFER: 'Chuyển khoản',
    QR: 'QR thanh toán',
    MOMO: 'MoMo',
    VNPAY: 'VNPay',
    ZALOPAY: 'ZaloPay',
    COD: 'COD',
    POS: 'POS',
    COMPLETED: 'Hoàn tất',
    PAID: 'Đã thanh toán',
    PENDING: 'Chờ thanh toán',
  };
  return labels[normalized] || normalized.replaceAll('_', ' ');
};

export const getReceiptPaymentStatusLabel = (status?: string | null, paidAmount?: number, totalAmount?: number) => {
  const normalized = String(status ?? '').trim().toUpperCase();
  if (normalized) {
    const labels: Record<string, string> = {
      PAID: 'Đã thanh toán',
      COMPLETED: 'Hoàn tất',
      SUCCESS: 'Thành công',
      CONFIRMED: 'Đã xác nhận',
      PENDING: 'Chờ thanh toán',
      PROCESSING: 'Đang xử lý',
      FAILED: 'Thất bại',
      CANCELLED: 'Đã hủy',
    };
    if (labels[normalized]) return labels[normalized];
  }
  if (typeof paidAmount === 'number' && typeof totalAmount === 'number' && paidAmount >= totalAmount) return 'Đã thanh toán';
  return 'Chưa thanh toán';
};

export const sumPaymentAmount = (payments: ReceiptPrintPayment[]) =>
  payments.reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0);
