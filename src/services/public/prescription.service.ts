import { getCartSessionId } from '@services/commerce/commerce.api';

export interface PrescriptionImage {
  id: string;
  name: string;
  previewUrl: string;
  uploadedAt: string;
}

const getDraftKey = () => `pharmacy_prescription_draft_${getCartSessionId()}`;
const ORDER_STATUS_KEY = 'pharmacy_prescription_order_status';

const readDraft = (): PrescriptionImage[] => {
  try {
    const raw = localStorage.getItem(getDraftKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeDraft = (items: PrescriptionImage[]) => {
  localStorage.setItem(getDraftKey(), JSON.stringify(items));
};

const readOrderStatus = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(ORDER_STATUS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeOrderStatus = (map: Record<string, string>) => {
  localStorage.setItem(ORDER_STATUS_KEY, JSON.stringify(map));
};

export const prescriptionService = {
  getDraft() {
    return readDraft();
  },
  addDraftFiles(files: FileList) {
    const current = readDraft();
    const next = Array.from(files).map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      previewUrl: URL.createObjectURL(file),
      uploadedAt: new Date().toISOString(),
    }));
    writeDraft([...current, ...next].slice(0, 5));
    return readDraft();
  },
  removeDraftFile(id: string) {
    const next = readDraft().filter((item) => item.id !== id);
    writeDraft(next);
    return next;
  },
  clearDraft() {
    localStorage.removeItem(getDraftKey());
  },
  isDraftReady() {
    return readDraft().length > 0;
  },
  saveOrderReviewWaiting(orderId: string) {
    const map = readOrderStatus();
    map[orderId] = 'WAITING_PHARMACIST_REVIEW';
    writeOrderStatus(map);
  },
  getOrderReviewStatus(orderId?: string) {
    if (!orderId) return '';
    return readOrderStatus()[orderId] || '';
  },
};

