const PAYMENT_STATUS_KEY = 'pharmacy_payment_status_map';

type PaymentStateMap = Record<string, 'PENDING' | 'PAID' | 'FAILED'>;

const readMap = (): PaymentStateMap => {
  try {
    const raw = localStorage.getItem(PAYMENT_STATUS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeMap = (value: PaymentStateMap) => {
  localStorage.setItem(PAYMENT_STATUS_KEY, JSON.stringify(value));
};

export const paymentFlowService = {
  getStatus(orderId?: string) {
    if (!orderId) return '';
    return readMap()[orderId] || '';
  },
  markPending(orderId: string) {
    const map = readMap();
    map[orderId] = 'PENDING';
    writeMap(map);
  },
  markPaid(orderId: string) {
    const map = readMap();
    map[orderId] = 'PAID';
    writeMap(map);
  },
  markFailed(orderId: string) {
    const map = readMap();
    map[orderId] = 'FAILED';
    writeMap(map);
  },
  canRetry(orderId?: string) {
    return this.getStatus(orderId) === 'FAILED';
  },
};

