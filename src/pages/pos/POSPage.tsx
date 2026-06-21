import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppButton, AppCard, ConfirmDialog, EmptyState } from '@components/common';
import { useCallback } from 'react';
import { catalogService } from '@services/catalog/catalog.service';
import { inventoryApi, posApi, posSessionApi, storeApi, posTerminalApi } from '@services/operation/operation.api';
import { userApi } from '@/api/user.api';
import type { Product } from '@services/catalog/catalog.types';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useBranchContext } from '@hooks/useBranchContext';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '@styles/pos/sale.css';
import type { AdminUser } from '@/api/user.api';
import { ROUTE_PATHS } from '@routes/route-paths';
import { notifyPosDataChanged } from './pos-sync';
import BarcodeScannerModal from './BarcodeScannerModal';
import { useAuth } from '@hooks/useAuth';
import { createSafeId } from '@utils/runtime';

type PosCartItem = {
  productId: string;
  sku?: string;
  barcode?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  availableQuantity?: number;
  subtotal: number;
  requiresPrescription?: boolean;
};

type UiPaymentMethod = 'CASH' | 'COD' | 'MOMO' | 'VNPAY' | 'ZALOPAY' | 'MOCK';
type PosCustomerBadge = 'GUEST' | 'EXISTING' | 'NEW';

type HeldPosCart = {
  id: string;
  name: string;
  customerName: string;
  customerPhone: string;
  customerBadge: PosCustomerBadge;
  selectedCustomerId?: string;
  doctorName: string;
  doctorNote: string;
  manualOrderNo: string;
  loyaltyPoints: string;
  taxPercent: string;
  saleChannel: string;
  priceTier: string;
  paymentReference: string;
  isWholesale: boolean;
  isSampleOrder: boolean;
  isDestroyed: boolean;
  paymentMethod: string;
  cashReceived: string;
  discountType: 'AMOUNT' | 'PERCENT';
  discountValue: string;
  note: string;
  items: PosCartItem[];
  createdAt: string;
  hasPrescriptionVerified?: boolean;
};

type PosInvoiceSnapshot = {
  id: string;
  name: string;
  cartItems: PosCartItem[];
  paymentMethod: UiPaymentMethod;
  qrPaymentConfirmed: boolean;
  cashReceived: string;
  customerName: string;
  customerPhone: string;
  customerBadge: PosCustomerBadge;
  doctorName: string;
  doctorNote: string;
  manualOrderNo: string;
  loyaltyPoints: string;
  taxPercent: string;
  saleChannel: string;
  priceTier: string;
  paymentReference: string;
  isWholesale: boolean;
  isSampleOrder: boolean;
  isDestroyed: boolean;
  selectedCustomerId?: string;
  discountType: 'AMOUNT' | 'PERCENT';
  discountValue: string;
  orderNote: string;
  hasPrescriptionVerified: boolean;
};

const POS_HELD_CARTS_KEY = 'pharmplus_pos_held_carts_v1';
const POS_GUEST_LABEL = 'Khách lẻ';
const inputClass =
  'w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring dark:bg-card';

const parseMoneyInput = (value: string) => Number((value || '').replace(/[^\d]/g, '') || 0);
const formatMoneyInput = (value: string) => {
  const digits = (value || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const mapPaymentMethodToBackend = (method: UiPaymentMethod): 'CASH' | 'COD' | 'BANK_TRANSFER' | 'E_WALLET' => {
  if (method === 'CASH' || method === 'COD') return method;
  if (method === 'VNPAY') return 'BANK_TRANSFER';
  return 'E_WALLET';
};

const asUiPaymentMethod = (value: string): UiPaymentMethod =>
  ['CASH', 'COD', 'MOMO', 'VNPAY', 'ZALOPAY', 'MOCK'].includes(value) ? (value as UiPaymentMethod) : 'CASH';

const QR_PAYMENT_METHODS = new Set<UiPaymentMethod>(['MOMO', 'VNPAY', 'ZALOPAY']);
const POS_PAYMENT_METHODS: UiPaymentMethod[] = ['CASH', 'COD', 'MOMO', 'VNPAY', 'ZALOPAY', 'MOCK'];
const getCartItemSubtotal = (item: PosCartItem) => item.quantity * item.unitPrice;
const isQrPaymentMethod = (method: UiPaymentMethod) => QR_PAYMENT_METHODS.has(method);
const getPaymentMethodLabel = (method: UiPaymentMethod) => {
  switch (method) {
    case 'CASH':
      return 'Tiền mặt';
    case 'COD':
      return 'COD';
    case 'MOMO':
      return 'MoMo';
    case 'VNPAY':
      return 'VNPay';
    case 'ZALOPAY':
      return 'ZaloPay';
    default:
      return method;
  }
};

const normalizePhone = (value: string) => {
  let cleaned = value.replace(/\D/g, '');
  if (cleaned.startsWith('84') && cleaned.length > 2) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
};

const createEmptyInvoice = (index: number): PosInvoiceSnapshot => ({
  id: createSafeId('pos-invoice'),
  name: `Hóa đơn ${index}`,
  cartItems: [],
  paymentMethod: 'CASH',
  qrPaymentConfirmed: false,
  cashReceived: '',
  customerName: POS_GUEST_LABEL,
  customerPhone: '',
  customerBadge: 'GUEST',
  doctorName: '',
  doctorNote: '',
  manualOrderNo: '',
  loyaltyPoints: '0',
  taxPercent: '0',
  saleChannel: 'OFFLINE_COUNTER',
  priceTier: 'RETAIL',
  paymentReference: '',
  isWholesale: false,
  isSampleOrder: false,
  isDestroyed: false,
  selectedCustomerId: undefined,
  discountType: 'AMOUNT',
  discountValue: '',
  orderNote: '',
  hasPrescriptionVerified: false,
});

const POSPage: React.FC = () => {
  const { t } = useTranslation('pos');
  const navigate = useNavigate();
  const { push } = useToast();
  const { user } = useAuth();
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const productSearchRef = useRef<HTMLInputElement | null>(null);
  const productCodeRef = useRef<HTMLInputElement | null>(null);

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [currentSession, setCurrentSession] = useState<any>(null);

  const sessionCode = useMemo(() => {
    if (!currentSession?.id) return '';
    const id = currentSession.id;
    if (id.length > 10) {
      const parts = id.split('-');
      const lastPart = parts[parts.length - 1] || id;
      return lastPart.slice(-5).toUpperCase();
    }
    return id.replace(/^CA-/i, '');
  }, [currentSession]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = useCallback((date: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const hh = pad(date.getHours());
    const mm = pad(date.getMinutes());
    const ss = pad(date.getSeconds());
    const dd = date.getDate();
    const MM = date.getMonth() + 1;
    const yyyy = date.getFullYear();
    return `${hh}:${mm}:${ss} ${dd}/${MM}/${yyyy}`;
  }, []);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      if (!selectedBranchId) return;
      try {
        const stores = await storeApi.list({ page: 1, limit: 1, branchId: selectedBranchId, status: 'ACTIVE' });
        const firstStore = stores.items?.[0];
        if (!firstStore?.id) return;
        const terminals = await posTerminalApi.list({
          page: 1,
          limit: 1,
          branchId: selectedBranchId,
          storeId: firstStore.id,
          status: 'ACTIVE',
        });
        const firstTerminal = terminals.items?.[0];
        if (!firstTerminal?.id) return;
        const session = await posSessionApi.current({
          branchId: selectedBranchId,
          storeId: firstStore.id,
          posTerminalId: firstTerminal.id,
        });
        if (active) {
          setCurrentSession(session);
        }
      } catch (err) {
        console.error('Failed to load active POS session:', err);
      }
    };
    void loadSession();
    return () => {
      active = false;
    };
  }, [selectedBranchId]);
  const initialInvoice = createEmptyInvoice(1);
  const [productSearchText, setProductSearchText] = useState('');
  const [productCodeText, setProductCodeText] = useState('');
  const [productSuggestions, setProductSuggestions] = useState<Product[]>([]);
  const [highlightedProductIndex, setHighlightedProductIndex] = useState<number>(-1);
  const [cartItems, setCartItems] = useState<PosCartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<UiPaymentMethod>('CASH');
  const [qrPaymentConfirmed, setQrPaymentConfirmed] = useState(false);
  const [cashReceived, setCashReceived] = useState('');
  const [customerName, setCustomerName] = useState(POS_GUEST_LABEL);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerBadge, setCustomerBadge] = useState<PosCustomerBadge>('GUEST');
  const [doctorName, setDoctorName] = useState('');
  const [doctorNote, setDoctorNote] = useState('');
  const [manualOrderNo, setManualOrderNo] = useState('');
  const [loyaltyPoints, setLoyaltyPoints] = useState('0');
  const [taxPercent, setTaxPercent] = useState('0');
  const [saleChannel, setSaleChannel] = useState('OFFLINE_COUNTER');
  const [priceTier, setPriceTier] = useState('RETAIL');
  const [paymentReference, setPaymentReference] = useState('');
  const [isWholesale, setIsWholesale] = useState(false);
  const [isSampleOrder, setIsSampleOrder] = useState(false);
  const [isDestroyed, setIsDestroyed] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(undefined);
  const [customerSuggestions, setCustomerSuggestions] = useState<AdminUser[]>([]);
  const [showCustomerSuggest, setShowCustomerSuggest] = useState(false);
  const [isLoadingCustomerSuggest, setIsLoadingCustomerSuggest] = useState(false);
  const [customerLookupMessage, setCustomerLookupMessage] = useState('');
  const [showQuickCustomerForm, setShowQuickCustomerForm] = useState(false);
  const [quickCustomerName, setQuickCustomerName] = useState('');
  const [quickCustomerPhone, setQuickCustomerPhone] = useState('');
  const [isCreatingQuickCustomer, setIsCreatingQuickCustomer] = useState(false);
  const [showProductSuggest, setShowProductSuggest] = useState(false);
  const [isLoadingProductSuggest, setIsLoadingProductSuggest] = useState(false);
  const [discountType, setDiscountType] = useState<'AMOUNT' | 'PERCENT'>('AMOUNT');
  const [discountValue, setDiscountValue] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [invoiceTabs, setInvoiceTabs] = useState<PosInvoiceSnapshot[]>(() => [initialInvoice]);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string>(() => initialInvoice.id);
  const [heldCarts, setHeldCarts] = useState<HeldPosCart[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saleError, setSaleError] = useState('');
  const [saleSuccess, setSaleSuccess] = useState<{ receiptId?: string; orderId?: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [productAvailableMap, setProductAvailableMap] = useState<Record<string, number>>({});
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [hasPrescriptionVerified, setHasPrescriptionVerified] = useState(false);

  useEffect(() => {
    productCodeRef.current?.focus();
  }, []);

  const captureActiveInvoice = (): PosInvoiceSnapshot => ({
    id: activeInvoiceId || initialInvoice.id,
    name: invoiceTabs.find((tab) => tab.id === activeInvoiceId)?.name || `Hóa đơn ${invoiceTabs.length || 1}`,
    cartItems,
    paymentMethod,
    qrPaymentConfirmed,
    cashReceived,
    customerName,
    customerPhone,
    customerBadge,
    doctorName,
    doctorNote,
    manualOrderNo,
    loyaltyPoints,
    taxPercent,
    saleChannel,
    priceTier,
    paymentReference,
    isWholesale,
    isSampleOrder,
    isDestroyed,
    selectedCustomerId,
    discountType,
    discountValue,
    orderNote,
    hasPrescriptionVerified,
  });

  const applyInvoiceSnapshot = (snapshot: PosInvoiceSnapshot) => {
    setCartItems(snapshot.cartItems);
    setPaymentMethod(snapshot.paymentMethod);
    setQrPaymentConfirmed(snapshot.qrPaymentConfirmed);
    setCashReceived(snapshot.cashReceived);
    setCustomerName(snapshot.customerName);
    setCustomerPhone(snapshot.customerPhone);
    setCustomerBadge(snapshot.customerBadge || 'GUEST');
    setDoctorName(snapshot.doctorName);
    setDoctorNote(snapshot.doctorNote);
    setManualOrderNo(snapshot.manualOrderNo);
    setLoyaltyPoints(snapshot.loyaltyPoints);
    setTaxPercent(snapshot.taxPercent);
    setSaleChannel(snapshot.saleChannel);
    setPriceTier(snapshot.priceTier);
    setPaymentReference(snapshot.paymentReference);
    setIsWholesale(snapshot.isWholesale);
    setIsSampleOrder(snapshot.isSampleOrder);
    setIsDestroyed(snapshot.isDestroyed);
    setSelectedCustomerId(snapshot.selectedCustomerId);
    setDiscountType(snapshot.discountType);
    setDiscountValue(snapshot.discountValue);
    setOrderNote(snapshot.orderNote);
    setHasPrescriptionVerified(snapshot.hasPrescriptionVerified || false);

    const hasRx = (snapshot.cartItems || []).some(item => item.requiresPrescription);
    if (hasRx) {
      setIsAdvancedOpen(true);
    }

    setProductSearchText('');
    setProductCodeText('');
    setProductSuggestions([]);
    setHighlightedProductIndex(-1);
    setShowProductSuggest(false);
    setCustomerSuggestions([]);
    setShowCustomerSuggest(false);
    setCustomerLookupMessage('');
    setShowQuickCustomerForm(false);
    setQuickCustomerName('');
    setQuickCustomerPhone('');
  };

  const persistActiveInvoice = (snapshot: PosInvoiceSnapshot = captureActiveInvoice()) => {
    setInvoiceTabs((prev) => prev.map((tab) => (tab.id === activeInvoiceId ? { ...snapshot, id: tab.id } : tab)));
  };

  const switchToInvoice = (id: string) => {
    const next = invoiceTabs.find((tab) => tab.id === id);
    if (!next || next.id === activeInvoiceId) return;
    persistActiveInvoice();
    setActiveInvoiceId(id);
    setSaleError('');
    setSaleSuccess(null);
    setConfirmClear(false);
    applyInvoiceSnapshot(next);
  };

  const createNewInvoice = () => {
    const currentSnapshot = captureActiveInvoice();
    const nextIndex = invoiceTabs.length + 1;
    const nextInvoice = createEmptyInvoice(nextIndex);
    setInvoiceTabs((prev) => prev.map((tab) => (tab.id === activeInvoiceId ? { ...currentSnapshot, id: tab.id } : tab)).concat(nextInvoice));
    setActiveInvoiceId(nextInvoice.id);
    setSaleError('');
    setSaleSuccess(null);
    setConfirmClear(false);
    applyInvoiceSnapshot(nextInvoice);
  };

  const total = useMemo(() => cartItems.reduce((sum, item) => sum + getCartItemSubtotal(item), 0), [cartItems]);
  const discountAmount = useMemo(() => {
    const raw = Number(discountValue || 0);
    if (!raw || raw <= 0) return 0;
    if (discountType === 'PERCENT') return Math.min(total, (total * raw) / 100);
    return Math.min(total, raw);
  }, [discountType, discountValue, total]);
  const finalTotal = useMemo(() => Math.max(0, total - discountAmount), [total, discountAmount]);
  const taxTotal = useMemo(() => {
    const tax = Number(taxPercent || 0);
    if (tax <= 0) return 0;
    return (finalTotal * tax) / 100;
  }, [taxPercent, finalTotal]);
  const payableTotal = useMemo(() => Math.max(0, finalTotal + taxTotal), [finalTotal, taxTotal]);
  const cashReceivedAmount = useMemo(() => parseMoneyInput(cashReceived), [cashReceived]);
  const qrAmount = useMemo(() => Math.max(0, Math.round(payableTotal)), [payableTotal]);
  const hasItems = cartItems.length > 0;
  const hasValidPayableTotal = payableTotal > 0;
  const hasSelectedPaymentMethod = Boolean(paymentMethod);
  const hasStockConflict = useMemo(
    () =>
      cartItems.some((item) => {
        const available = productAvailableMap[item.productId];
        return available !== undefined && item.quantity > available;
      }),
    [cartItems, productAvailableMap],
  );
  const isCashPayment = paymentMethod === 'CASH';
  const isCodPayment = paymentMethod === 'COD';
  const isOnlinePayment = isQrPaymentMethod(paymentMethod);
  const isCashPaymentValid = !isCashPayment || cashReceivedAmount >= payableTotal;
  const isOnlinePaymentValid = !isOnlinePayment || qrPaymentConfirmed;
  const shouldShowQr = hasItems && hasValidPayableTotal && isOnlinePayment;
  const hasPrescriptionItem = useMemo(() => cartItems.some((item) => item.requiresPrescription), [cartItems]);

  const submitDisabledReason = useMemo(() => {
    if (isSubmitting) return 'Đang xử lý hóa đơn POS.';
    if (!selectedBranchId || !selectedWarehouseId) return t('sale.validationMissingContext');
    if (!hasItems) return 'Chưa có sản phẩm trong hóa đơn. Tìm sản phẩm hoặc quét mã vạch để thêm.';
    if (!hasValidPayableTotal) return t('sale.validationInvalidTotal');
    if (!hasSelectedPaymentMethod) return 'Vui lòng chọn phương thức thanh toán.';

    if (hasPrescriptionItem) {
      if (!manualOrderNo.trim()) return t('sale.validationMissingRxNumber', { defaultValue: 'Vui lòng nhập Số đơn thuốc / Mã đơn.' });
      if (!doctorName.trim()) return t('sale.validationMissingRxDoctor', { defaultValue: 'Vui lòng nhập Bác sĩ kê đơn.' });
      if (!hasPrescriptionVerified) return t('sale.validationMissingRxVerify', { defaultValue: 'Vui lòng xác nhận đã kiểm tra đơn thuốc giấy hợp lệ.' });
    }

    if (hasStockConflict) return 'Có sản phẩm vượt quá tồn kho hiện có. Vui lòng kiểm tra lại số lượng.';
    if (!isCashPaymentValid) return t('sale.validationNotEnoughCash');
    if (!isOnlinePaymentValid) return 'Vui lòng xác nhận thanh toán QR thành công trước khi lưu hóa đơn.';
    return '';
  }, [
    hasItems,
    hasSelectedPaymentMethod,
    hasStockConflict,
    hasValidPayableTotal,
    isCashPaymentValid,
    isOnlinePaymentValid,
    isSubmitting,
    selectedBranchId,
    selectedWarehouseId,
    t,
    hasPrescriptionItem,
    manualOrderNo,
    doctorName,
    hasPrescriptionVerified,
  ]);
  const canSubmitSale = submitDisabledReason === '';
  const paymentStatusLabel = useMemo(() => {
    if (!hasItems || !hasValidPayableTotal) return 'Chờ thanh toán';
    if (paymentMethod === 'CASH') return cashReceivedAmount >= payableTotal ? 'Đã thanh toán' : 'Chờ thanh toán';
    if (paymentMethod === 'COD') return 'Chờ thanh toán';
    if (shouldShowQr) return qrPaymentConfirmed ? 'Đã thanh toán' : 'Chờ thanh toán';
    return 'Đã thanh toán';
  }, [cashReceivedAmount, hasItems, hasValidPayableTotal, payableTotal, paymentMethod, qrPaymentConfirmed, shouldShowQr]);
  const paymentStatusClass = paymentStatusLabel === 'Đã thanh toán' ? 'is-paid' : 'is-pending';
  const customerBadgeLabel = customerBadge === 'EXISTING' ? 'Khách cũ' : customerBadge === 'NEW' ? 'Khách mới' : 'Khách lẻ';
  const canQuickCreateCustomer = Boolean(normalizePhone(customerPhone)) && !selectedCustomerId && !isLoadingCustomerSuggest;

  const changeAmount = useMemo(() => {
    if (paymentMethod !== 'CASH') return 0;
    const cash = cashReceivedAmount;
    return Math.max(0, cash - payableTotal);
  }, [cashReceivedAmount, paymentMethod, payableTotal]);

  const qrPaymentReference = useMemo(
    () => paymentReference.trim() || `POS-${Date.now().toString().slice(-8)}`,
    [paymentReference],
  );
  const qrImageUrl = useMemo(() => {
    if (!shouldShowQr) return '';
    const mockPayload = [
      'PHARMPLUS',
      'THANH TOAN THANH CONG',
      `SO TIEN: ${qrAmount} VND`,
      `MA: ${qrPaymentReference}`,
      `PHUONG THUC: ${paymentMethod}`,
    ].join('\n');
    const template =
      (import.meta.env.VITE_POS_QR_IMAGE_URL_TEMPLATE as string | undefined) ||
      'https://api.qrserver.com/v1/create-qr-code/?size=260x260&data={payload}';
    return template
      .replaceAll('{amount}', encodeURIComponent(String(qrAmount)))
      .replaceAll('{reference}', encodeURIComponent(qrPaymentReference))
      .replaceAll('{method}', encodeURIComponent(paymentMethod))
      .replaceAll('{payload}', encodeURIComponent(mockPayload));
  }, [paymentMethod, qrAmount, qrPaymentReference, shouldShowQr]);

  useEffect(() => {
    setQrPaymentConfirmed(false);
  }, [paymentMethod, payableTotal]);

  const loadHeldCarts = () => {
    try {
      const raw = localStorage.getItem(POS_HELD_CARTS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as HeldPosCart[];
      if (Array.isArray(parsed)) setHeldCarts(parsed);
    } catch {
      setHeldCarts([]);
    }
  };

  const saveHeldCarts = (next: HeldPosCart[]) => {
    setHeldCarts(next);
    localStorage.setItem(POS_HELD_CARTS_KEY, JSON.stringify(next));
  };

  const resetProductSearch = useCallback(() => {
    setProductSearchText('');
    setProductCodeText('');
    setProductSuggestions([]);
    setHighlightedProductIndex(-1);
    setShowProductSuggest(false);
  }, []);

  const focusProductCodeInput = useCallback(() => {
    productCodeRef.current?.focus();
    productCodeRef.current?.select?.();
  }, []);

  const syncInventoryAvailability = useCallback(
    async (products: Product[]) => {
      if (!selectedWarehouseId || products.length === 0) {
        return products;
      }

      const stockChecks = await Promise.all(
        products.map(async (product) => {
          try {
            const inv = await inventoryApi.list({
              page: 1,
              limit: 100,
              warehouseId: selectedWarehouseId,
              productId: product.id,
            });
            const available = (inv.items || []).reduce((sum, row) => sum + Number(row.availableQuantity ?? row.quantity ?? 0), 0);
            return { productId: product.id, available };
          } catch (error: any) {
            if (error?.response?.status === 401 || error?.response?.status === 403 || error?.response?.status === 503) {
              return { productId: product.id, available: null as number | null };
            }
            throw error;
          }
        }),
      );

      const nextAvailableMap: Record<string, number> = {};
      stockChecks.forEach((entry) => {
        if (entry.available !== null) nextAvailableMap[entry.productId] = entry.available;
      });
      setProductAvailableMap((prev) => ({ ...prev, ...nextAvailableMap }));
      return products;
    },
    [selectedWarehouseId],
  );

  const fetchProductsByName = useCallback(
    async (params: { searchTerm?: string; limit?: number }) => {
      const data = await catalogService.getProducts({
        page: 1,
        limit: params.limit ?? 20,
        search: params.searchTerm || undefined,
      });
      return syncInventoryAvailability(data.items);
    },
    [syncInventoryAvailability],
  );

  const lookupProductByCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return null;

      try {
        const byBarcode = await catalogService.getProductByBarcode(code);
        await syncInventoryAvailability([byBarcode]);
        return byBarcode;
      } catch {
        // Ignore and continue with SKU lookup.
      }

      try {
        const bySku = await catalogService.getProductBySku(code);
        await syncInventoryAvailability([bySku]);
        return bySku;
      } catch {
        // Ignore and report not-found after both exact lookups fail.
      }

      return null;
    },
    [syncInventoryAvailability],
  );

  const syncProductSearchFields = useCallback((product: Product, preferredCode?: string) => {
    setProductSearchText(product.name || '');
    setProductCodeText(preferredCode || product.barcode || product.sku || '');
  }, []);

  useEffect(() => {
    loadHeldCarts();
  }, []);

  useEffect(() => {
    let active = true;
    const q = productSearchText.trim();
    if (!q) {
      setShowProductSuggest(false);
      setProductSuggestions([]);
      setHighlightedProductIndex(-1);
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoadingProductSuggest(true);
        const rawItems = await fetchProductsByName({
          searchTerm: q,
          limit: 8,
        });
        if (!active) return;
        setProductSuggestions(rawItems);
        setHighlightedProductIndex(rawItems.length > 0 ? 0 : -1);
        setShowProductSuggest(rawItems.length > 0);
      } catch {
        if (!active) return;
        setProductSuggestions([]);
        setHighlightedProductIndex(-1);
        setShowProductSuggest(true);
      } finally {
        if (active) setIsLoadingProductSuggest(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchProductsByName, productSearchText]);

  useEffect(() => {
    let active = true;
    const normalizedPhone = normalizePhone(customerPhone);

    if (!normalizedPhone) {
      setCustomerSuggestions([]);
      setShowCustomerSuggest(false);
      setCustomerLookupMessage('');
      if (!selectedCustomerId && (customerName === '' || customerName === POS_GUEST_LABEL)) {
        setCustomerName(POS_GUEST_LABEL);
        setCustomerBadge('GUEST');
      }
      return () => {
        active = false;
      };
    }

    if (selectedCustomerId) {
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoadingCustomerSuggest(true);
        const res = await userApi.list({ page: 1, limit: 20, search: normalizedPhone });
        const apiItems = (res.items || []).filter(
          (user: AdminUser) =>
            (user.roleCode === 'CUSTOMER' || user.role === 'CUSTOMER' || !user.roleCode) &&
            Boolean(user.id && user.phone),
        ) as AdminUser[];
        const exactMatch = apiItems.find((user) => normalizePhone(user.phone || '') === normalizedPhone);
        if (!active) return;

        if (exactMatch) {
          setSelectedCustomerId(exactMatch.id);
          setCustomerName(exactMatch.fullName || exactMatch.name || POS_GUEST_LABEL);
          setCustomerBadge('EXISTING');
          setCustomerSuggestions(apiItems.slice(0, 8));
          setShowCustomerSuggest(apiItems.length > 1);
          setCustomerLookupMessage('');
          setShowQuickCustomerForm(false);
          setQuickCustomerName('');
          setQuickCustomerPhone('');
          return;
        }

        setSelectedCustomerId(undefined);
        setCustomerSuggestions(apiItems.slice(0, 8));
        setShowCustomerSuggest(apiItems.length > 0);
        setCustomerLookupMessage('Chưa có khách hàng này.');
        if (customerBadge !== 'NEW') {
          setCustomerBadge('GUEST');
        }
      } catch {
        if (!active) return;
        setCustomerSuggestions([]);
        setShowCustomerSuggest(false);
        setCustomerLookupMessage('Chưa có khách hàng này.');
        if (customerBadge !== 'NEW') {
          setCustomerBadge('GUEST');
        }
      } finally {
        if (active) setIsLoadingCustomerSuggest(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerBadge, customerName, customerPhone, selectedCustomerId]);

  const pickCustomer = useCallback((user: AdminUser, badge: PosCustomerBadge = 'EXISTING') => {
    setSelectedCustomerId(user.id);
    setCustomerName(user.fullName || user.name || POS_GUEST_LABEL);
    setCustomerPhone(user.phone || '');
    setCustomerBadge(badge);
    setCustomerLookupMessage('');
    setQuickCustomerName('');
    setQuickCustomerPhone('');
    setShowQuickCustomerForm(false);
    setShowCustomerSuggest(false);
  }, []);

  const markAsGuestCustomer = useCallback(() => {
    setSelectedCustomerId(undefined);
    setCustomerName(POS_GUEST_LABEL);
    setCustomerPhone('');
    setCustomerBadge('GUEST');
    setCustomerSuggestions([]);
    setShowCustomerSuggest(false);
    setCustomerLookupMessage('');
    setQuickCustomerName('');
    setQuickCustomerPhone('');
    setShowQuickCustomerForm(false);
  }, []);

  const searchCustomerByPhone = useCallback(async (rawPhone?: string) => {
    const nextPhone = String(rawPhone ?? customerPhone).trim();
    const normalizedPhone = normalizePhone(nextPhone);
    if (!normalizedPhone) {
      markAsGuestCustomer();
      return undefined;
    }

    try {
      setIsLoadingCustomerSuggest(true);
      const res = await userApi.list({ page: 1, limit: 20, search: normalizedPhone });
      const apiItems = (res.items || []).filter(
        (user: AdminUser) =>
          (user.roleCode === 'CUSTOMER' || user.role === 'CUSTOMER' || !user.roleCode) &&
          Boolean(user.id && user.phone),
      ) as AdminUser[];
      const exactMatch = apiItems.find((user) => normalizePhone(user.phone || '') === normalizedPhone);

      setCustomerSuggestions(apiItems.slice(0, 8));
      setShowCustomerSuggest(Boolean(exactMatch) && apiItems.length > 1);

      if (exactMatch) {
        pickCustomer(exactMatch, 'EXISTING');
        return exactMatch;
      }

      setSelectedCustomerId(undefined);
      setCustomerPhone(nextPhone);
      setCustomerLookupMessage('Chưa có khách hàng này.');
      if (customerBadge !== 'NEW') {
        setCustomerBadge('GUEST');
      }
      return undefined;
    } finally {
      setIsLoadingCustomerSuggest(false);
    }
  }, [customerBadge, customerPhone, markAsGuestCustomer, pickCustomer]);

  const openQuickCreateCustomer = useCallback(() => {
    setQuickCustomerName(customerName && customerName !== POS_GUEST_LABEL ? customerName : '');
    setQuickCustomerPhone(customerPhone);
    setShowQuickCustomerForm(true);
  }, [customerName, customerPhone]);

  const createQuickCustomer = useCallback(async () => {
    const fullName = quickCustomerName.trim();
    const normalizedPhone = normalizePhone(quickCustomerPhone);

    if (!fullName) {
      push('Vui lòng nhập tên khách hàng.', 'error');
      return;
    }

    if (!normalizedPhone) {
      push('Vui lòng nhập số điện thoại hợp lệ.', 'error');
      return;
    }

    try {
      setIsCreatingQuickCustomer(true);
      const existing = await searchCustomerByPhone(normalizedPhone);
      if (existing?.id) {
        push('Số điện thoại này đã tồn tại. Đã gắn khách cũ vào hóa đơn.', 'info');
        return;
      }

      const suffix = Date.now().toString();
      const created = await userApi.create({
        username: `pos_${normalizedPhone}_${suffix}`,
        email: `pos-${normalizedPhone}-${suffix}@customer.local`,
        fullName,
        phone: normalizedPhone,
        password: 'Pos@123456',
        roleCode: 'CUSTOMER',
        status: 'ACTIVE',
      });

      pickCustomer(
        {
          ...created,
          id: created.id,
          fullName: created.fullName || fullName,
          phone: created.phone || normalizedPhone,
        } as AdminUser,
        'NEW',
      );
      push('Tạo khách hàng nhanh thành công.', 'success');
    } catch (error) {
      push(getErrorMessage(error), 'error');
    } finally {
      setIsCreatingQuickCustomer(false);
    }
  }, [pickCustomer, push, quickCustomerName, quickCustomerPhone, searchCustomerByPhone]);

  const addProduct = useCallback((product: Product) => {
    let wasAdded = false;
    const available = productAvailableMap[product.id];
    if (available !== undefined && available <= 0) {
      push('Sản phẩm không đủ tồn kho.', 'error');
      return false;
    }
    setCartItems((prev) => {
      const found = prev.find((item) => item.productId === product.id);
      if (found) {
        if (available !== undefined && found.quantity >= available) {
          push('Sản phẩm không đủ tồn kho.', 'error');
          return prev;
        }
        wasAdded = true;
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.unitPrice }
            : item,
        );
      }
      wasAdded = true;
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          barcode: product.barcode || undefined,
          name: product.name,
          unitPrice: Number(product.basePrice || 0),
          quantity: 1,
          subtotal: Number(product.basePrice || 0),
          requiresPrescription: product.requiresPrescription,
        },
      ];
    });
    if (wasAdded) {
      resetProductSearch();
      focusProductCodeInput();
      if (product.requiresPrescription) {
        setIsAdvancedOpen(true);
      }
    }
    return wasAdded;
  }, [focusProductCodeInput, productAvailableMap, push, resetProductSearch, setIsAdvancedOpen]);

  const updateQuantity = (productId: string, quantity: number) => {
    const validQty = Math.max(1, quantity);
    const available = productAvailableMap[productId];
    const nextQty = available !== undefined ? Math.min(validQty, Math.max(available, 1)) : validQty;
    if (available !== undefined && validQty > available) {
      push(`Số lượng tối đa có thể bán: ${available}`, 'error');
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: nextQty, subtotal: nextQty * item.unitPrice } : item,
      ),
    );
  };

  const removeItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => setCartItems([]);

  const resetCurrentCartState = useCallback((options?: { preserveSaleSuccess?: boolean }) => {
    const currentTab = invoiceTabs.find((tab) => tab.id === activeInvoiceId);
    const cleared = {
      ...createEmptyInvoice(currentTab ? Number(currentTab.name.replace(/[^\d]/g, '')) || invoiceTabs.length : invoiceTabs.length),
      id: activeInvoiceId,
      name: currentTab?.name || `Hóa đơn ${invoiceTabs.length || 1}`,
    };
    applyInvoiceSnapshot(cleared);
    setInvoiceTabs((prev) => prev.map((tab) => (tab.id === activeInvoiceId ? cleared : tab)));
    setSaleError('');
    if (!options?.preserveSaleSuccess) {
      setSaleSuccess(null);
    }
    setConfirmClear(false);
  }, [activeInvoiceId, invoiceTabs]);

  const pickProduct = useCallback((product: Product) => {
    syncProductSearchFields(product);
    addProduct(product);
    setShowProductSuggest(false);
  }, [addProduct, syncProductSearchFields]);

  const handleProductNameSubmit = useCallback(async () => {
    const keyword = productSearchText.trim();
    if (!keyword) {
      push('Vui lòng nhập tên sản phẩm.', 'error');
      return;
    }

    const selectedProduct =
      highlightedProductIndex >= 0 ? productSuggestions[highlightedProductIndex] : undefined;

    if (selectedProduct) {
      pickProduct(selectedProduct);
      return;
    }

    if (productSuggestions.length === 1) {
      pickProduct(productSuggestions[0]);
      return;
    }

    push('Vui lòng chọn sản phẩm trong danh sách.', 'error');
  }, [highlightedProductIndex, pickProduct, productSearchText, productSuggestions, push]);

  const handleProductCodeSubmit = useCallback(
    async (rawCode?: string, options?: { keepCodeOnMiss?: boolean; source?: 'manual' | 'camera' }) => {
      const code = String(rawCode ?? productCodeText).trim();
      if (!code) return;

      try {
        setIsSearching(true);
        const matchedProduct = await lookupProductByCode(code);

        if (!matchedProduct) {
          setProductCodeText(code);
          if (!options?.keepCodeOnMiss) {
            setProductSearchText('');
          }
          push(
            options?.source === 'camera'
              ? 'Không tìm thấy sản phẩm với mã vạch này.'
              : 'Không tìm thấy sản phẩm với mã này.',
            'error',
          );
          focusProductCodeInput();
          return;
        }

        syncProductSearchFields(matchedProduct, code);
        const added = addProduct(matchedProduct);
        if (added && options?.source === 'camera') {
          push('Đã thêm sản phẩm từ mã vạch.', 'success');
        }
      } catch (error) {
        push(getErrorMessage(error), 'error');
      } finally {
        setIsSearching(false);
      }
    },
    [addProduct, focusProductCodeInput, lookupProductByCode, productCodeText, push, syncProductSearchFields],
  );

  const isCameraScanSupported = useCallback(() => {
    if (typeof window === 'undefined') return false;
    const hostname = window.location.hostname;
    return window.isSecureContext || hostname === 'localhost' || hostname === '127.0.0.1';
  }, []);

  const handleOpenScanner = useCallback(() => {
    if (!isCameraScanSupported()) {
      push(
        'Tính năng quét bằng camera cần chạy trên HTTPS hoặc localhost. Với link HTTP hiện tại, vui lòng dùng máy quét mã vạch vật lý hoặc nhập mã bằng tay.',
        'info',
      );
      return;
    }
    setIsScannerOpen(true);
  }, [isCameraScanSupported, push]);

  const handleDetectedBarcode = useCallback(
    async (code: string) => {
      setProductCodeText(code);
      setProductSearchText('');
      await handleProductCodeSubmit(code, { keepCodeOnMiss: true, source: 'camera' });
    },
    [handleProductCodeSubmit],
  );

  const holdCurrentCart = () => {
    if (cartItems.length === 0) {
      push(t('sale.validationEmptyCart'), 'error');
      return;
    }
    const next: HeldPosCart[] = [
      {
        id: createSafeId('pos-held-cart'),
        name: `Đơn tạm ${heldCarts.length + 1}`,
        customerName,
        customerPhone,
        customerBadge,
        selectedCustomerId,
        doctorName,
        doctorNote,
        manualOrderNo,
        loyaltyPoints,
        taxPercent,
        saleChannel,
        priceTier,
        paymentReference,
        isWholesale,
        isSampleOrder,
        isDestroyed,
        paymentMethod,
        cashReceived,
        discountType,
        discountValue,
        note: orderNote,
        items: cartItems,
        createdAt: new Date().toISOString(),
        hasPrescriptionVerified,
      },
      ...heldCarts,
    ];
    saveHeldCarts(next);
    resetCurrentCartState();
    push('Đã lưu đơn tạm.', 'success');
  };

  const restoreHeldCart = (id: string) => {
    const found = heldCarts.find((item) => item.id === id);
    if (!found) return;
    setCartItems(found.items);
    setCustomerName(found.customerName);
    setCustomerPhone(found.customerPhone);
    setCustomerBadge(found.customerBadge || 'GUEST');
    setDoctorName(found.doctorName || '');
    setDoctorNote(found.doctorNote || '');
    setManualOrderNo(found.manualOrderNo || '');
    setLoyaltyPoints(found.loyaltyPoints || '0');
    setTaxPercent(found.taxPercent || '0');
    setSaleChannel(found.saleChannel || 'OFFLINE_COUNTER');
    setPriceTier(found.priceTier || 'RETAIL');
    setPaymentReference(found.paymentReference || '');
    setIsWholesale(Boolean(found.isWholesale));
    setIsSampleOrder(Boolean(found.isSampleOrder));
    setIsDestroyed(Boolean(found.isDestroyed));
    setSelectedCustomerId(found.selectedCustomerId);
    setPaymentMethod(asUiPaymentMethod(found.paymentMethod));
    setCashReceived(found.cashReceived);
    setDiscountType(found.discountType);
    setDiscountValue(found.discountValue);
    setOrderNote(found.note);
    setHasPrescriptionVerified(Boolean(found.hasPrescriptionVerified));

    const hasRx = (found.items || []).some(item => item.requiresPrescription);
    if (hasRx) {
      setIsAdvancedOpen(true);
    }

    saveHeldCarts(heldCarts.filter((item) => item.id !== id));
  };

  const removeHeldCart = (id: string) => {
    saveHeldCarts(heldCarts.filter((item) => item.id !== id));
  };

  const submitSale = useCallback(async () => {
    setSaleError('');
    setSaleSuccess(null);

    if (submitDisabledReason) {
      setSaleError(submitDisabledReason);
      push(submitDisabledReason, 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          sku: item.sku,
          productNameSnapshot: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        paymentMethod: mapPaymentMethodToBackend(paymentMethod),
        customerUserId: selectedCustomerId,
        discountTotal: discountAmount,
        taxTotal,
        amountPaid: paymentMethod === 'CASH' ? cashReceivedAmount : payableTotal,
      };
      const result = await posApi.submit(payload);

      if (hasPrescriptionItem) {
        const prescriptionData = {
          requiresPrescription: true,
          prescriptionNumber: manualOrderNo,
          prescriptionDoctorName: doctorName,
          prescriptionDiagnosis: doctorNote,
          hasPrescriptionVerified: hasPrescriptionVerified,
        };
        if (result.receiptId) {
          localStorage.setItem(`prescription_receipt_${result.receiptId}`, JSON.stringify(prescriptionData));
        }
        if (result.id) {
          localStorage.setItem(`prescription_order_${result.id}`, JSON.stringify(prescriptionData));
        }
      }

      resetCurrentCartState({ preserveSaleSuccess: true });
      setSaleSuccess({ receiptId: result.receiptId, orderId: result.id });
      notifyPosDataChanged({ orderId: result.id, receiptId: result.receiptId, source: 'sale' });
      push('Tạo hóa đơn POS thành công', 'success');
    } catch (error) {
      const message = getErrorMessage(error);
      const normalized = (message || '').toLowerCase();
      if (normalized.includes('no open pos session')) {
        const shiftMessage = 'Chưa mở ca bán. Vui lòng mở ca trước khi bán hàng.';
        setSaleError(shiftMessage);
        push('Chuyển sang màn hình ca bán để mở ca.', 'info');
        navigate(ROUTE_PATHS.POS_SHIFT);
      } else {
        setSaleError(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    cartItems,
    cashReceivedAmount,
    discountAmount,
    navigate,
    payableTotal,
    paymentMethod,
    push,
    resetCurrentCartState,
    selectedCustomerId,
    submitDisabledReason,
    taxTotal,
    hasPrescriptionItem,
    manualOrderNo,
    doctorName,
    doctorNote,
    hasPrescriptionVerified,
  ]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;

      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toUpperCase();
      const isTypingField = tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || Boolean(target?.isContentEditable);

      if (event.key === 'F3') {
        event.preventDefault();
        productCodeRef.current?.focus();
        productCodeRef.current?.select?.();
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        setShowCustomerSuggest(false);
        setShowProductSuggest(false);
        setConfirmClear(false);
        return;
      }

      if (event.key === 'F7') {
        event.preventDefault();
        void submitSale();
        return;
      }

      if (event.key === 'Enter') {
        if (showProductSuggest && productSuggestions.length > 0) {
          event.preventDefault();
          const selectedProduct =
            highlightedProductIndex >= 0 ? productSuggestions[highlightedProductIndex] : productSuggestions[0];
          if (selectedProduct) {
            pickProduct(selectedProduct);
          }
          return;
        }

        if (!isTypingField && productSuggestions.length > 0) {
          event.preventDefault();
          const selectedProduct =
            highlightedProductIndex >= 0 ? productSuggestions[highlightedProductIndex] : productSuggestions[0];
          if (selectedProduct) {
            pickProduct(selectedProduct);
          }
        }
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [
    canSubmitSale,
    highlightedProductIndex,
    pickProduct,
    productSuggestions,
    submitSale,
    showProductSuggest,
  ]);

  if (!selectedBranchId || !selectedWarehouseId) {
    return (
      <div data-testid='pos-sale-page' className='space-y-4'>
        <EmptyState title={t('sale.emptyBranchWarehouse')} description={t('sale.emptyBranchWarehouseDesc')} />
      </div>
    );
  }

  return (
    <div data-testid='pos-sale-page' className='pos-detail-page'>
      <div className='pos-detail-topbar w-full justify-between'>
        <div className='flex items-center gap-2'>
          {invoiceTabs.map((invoice) => (
            <button
              key={invoice.id}
              type='button'
              className={`pos-detail-tab ${invoice.id === activeInvoiceId ? 'is-active' : ''}`}
              onClick={() => switchToInvoice(invoice.id)}
            >
              {invoice.name}
            </button>
          ))}
          <button className='pos-detail-tab-add' type='button' onClick={createNewInvoice}>+</button>
        </div>
        <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-xl border border-border/60'>
          <span className='font-medium text-foreground'>Thời gian bán: {formatDateTime(currentDate)}</span>
          <span className='h-3 w-px bg-border' />
          <span>
            {currentSession?.id ? `Ca: CA-${sessionCode}` : 'Chưa mở ca'}
            {' · '}
            Thu ngân: <strong className='text-foreground'>{user?.fullName || user?.name || user?.username || 'Super Admin Demo'}</strong>
          </span>
        </div>
      </div>

      <AppCard className='pos-detail-shell' style={{ overflowY: 'auto' }}>
        <section className='pos-order-summary' aria-label='Thông tin đơn hàng'>
          <div className='pos-detail-topbar'>
            <div className='pos-detail-tab is-active'>Hóa đơn 1</div>
            <button className='pos-detail-tab-add' onClick={() => resetCurrentCartState()}>+</button>
          </div>

          <div className='pos-detail-form-grid items-start gap-4 pos-order-summary__primary' style={{ alignItems: 'start' }}>
            <div className='pos-detail-field pos-customer-field flex flex-col justify-start col-span-3'>
              <span className='mb-1 inline-flex min-h-6 items-center'>{t('sale.customer', 'Khách hàng')}</span>
              <input
                className={inputClass}
                value={customerBadge === 'GUEST' && customerName === POS_GUEST_LABEL ? '' : customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (selectedCustomerId) {
                    setSelectedCustomerId(undefined);
                    setCustomerBadge('GUEST');
                  }
                }}
                onFocus={() => setShowCustomerSuggest(true)}
                onBlur={() => setTimeout(() => setShowCustomerSuggest(false), 150)}
                placeholder='Khách lẻ hoặc tìm khách hàng'
              />
              {showCustomerSuggest && (
                <div className='pos-customer-suggest'>
                  <button
                    type='button'
                    className='pos-customer-suggest-item font-semibold text-primary'
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={markAsGuestCustomer}
                  >
                    <span>Bán cho khách lẻ</span>
                    <small>Mặc định</small>
                  </button>
                  {isLoadingCustomerSuggest && <div className='pos-customer-suggest-item muted'>Đang tìm khách hàng...</div>}
                  {!isLoadingCustomerSuggest && customerSuggestions.length === 0 && (customerBadge !== 'GUEST' || customerName !== POS_GUEST_LABEL) && customerName.trim() && (
                    <div className='pos-customer-suggest-item muted'>Không có khách hàng phù hợp</div>
                  )}
                  {!isLoadingCustomerSuggest &&
                    customerSuggestions.map((user) => (
                      <button
                        key={user.id}
                        type='button'
                        className='pos-customer-suggest-item'
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickCustomer(user)}
                      >
                        <span>{user.fullName || user.name || 'Khách lẻ'}</span>
                        <small>{user.phone || '-'}</small>
                      </button>
                    ))}
                </div>
              )}
            </div>
            <div className='pos-detail-field flex flex-col justify-start col-span-3'>
              <span className='mb-1 inline-flex min-h-6 items-center'>Số điện thoại</span>
              <input
                className={inputClass}
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  if (selectedCustomerId) {
                    setSelectedCustomerId(undefined);
                    setCustomerName('');
                    setCustomerBadge('GUEST');
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void searchCustomerByPhone(customerPhone);
                  }
                }}
                placeholder='Nhập số điện thoại để tìm khách cũ'
              />
              {(customerLookupMessage || canQuickCreateCustomer) && (
                <div className='mt-2 flex flex-col gap-1 text-xs'>
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                    {customerLookupMessage && <span className='text-amber-600'>{customerLookupMessage}</span>}
                    {canQuickCreateCustomer && (
                      <button type='button' className='font-medium text-primary underline-offset-2 hover:underline' onClick={openQuickCreateCustomer}>
                        Tạo khách nhanh
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <label className='pos-detail-field flex flex-col justify-start col-span-3'>
              <span className='mb-1 inline-flex min-h-6 items-center'>Trạng thái thanh toán</span>
              <input className={inputClass} value={paymentStatusLabel} readOnly />
            </label>

            <div className='pos-detail-field flex flex-col justify-start col-span-3'>
              <span className='mb-1 inline-flex min-h-6 items-center' />
              <div className='flex items-center h-[42px]'>
                <button
                  type='button'
                  className='pos-advanced-toggle'
                  onClick={() => setIsAdvancedOpen((value) => !value)}
                  aria-expanded={isAdvancedOpen}
                >
                  <span>Thông tin nâng cao</span>
                  <span className={`pos-advanced-toggle__chevron ${isAdvancedOpen ? 'is-open' : ''}`}>▼</span>
                </button>
              </div>
            </div>
          </div>

          {isAdvancedOpen && (
            <div className='mt-3 mb-2 p-4 bg-muted/30 rounded-xl border border-border/80 space-y-3 w-full'>
              <div className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
                Thông tin nâng cao
              </div>
              {hasPrescriptionItem && (
                <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-xl text-red-600 dark:text-red-400 text-xs font-medium w-full">
                  <span className="text-sm">⚠️</span>
                  <span>{t('sale.prescriptionWarning', { defaultValue: 'Đơn hàng có thuốc kê đơn. Vui lòng nhập thông tin đơn thuốc trước khi thanh toán.' })}</span>
                </div>
              )}
              <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 items-start'>
                <label className='pos-detail-field flex flex-col justify-start'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>Điểm hiện có</span>
                  <input className={inputClass} value='1' readOnly />
                </label>
                <label className='pos-detail-field flex flex-col justify-start'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>Điểm sử dụng</span>
                  <input className={inputClass} value={loyaltyPoints} onChange={(e) => setLoyaltyPoints(e.target.value)} />
                </label>
                <label className='pos-detail-field flex flex-col justify-start'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>
                    {hasPrescriptionItem ? t('sale.manualOrderNoRx', { defaultValue: 'Số đơn thuốc / Mã đơn' }) : 'Số phiếu'}
                  </span>
                  <input className={inputClass} value={manualOrderNo || saleSuccess?.orderId || ''} onChange={(e) => setManualOrderNo(e.target.value)} />
                </label>
                <label className='pos-detail-field flex flex-col justify-start'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>
                    {t('sale.doctorNameRx', { defaultValue: 'Bác sĩ kê đơn' })}
                  </span>
                  <input className={inputClass} value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder='Nhập tên bác sĩ' />
                </label>
                <label className='pos-detail-field flex flex-col justify-start'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>Bảng giá</span>
                  <select className={inputClass} value={priceTier} onChange={(e) => setPriceTier(e.target.value)}>
                    <option value='RETAIL'>Bán lẻ</option>
                    <option value='WHOLESALE'>Bán buôn</option>
                    <option value='INSURANCE'>Bảo hiểm</option>
                  </select>
                </label>
                <label className='pos-detail-field flex flex-col justify-start'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>VAT %</span>
                  <input className={inputClass} type='number' min={0} value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} />
                </label>
                <label className='pos-detail-field flex flex-col justify-start xl:col-span-2'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>Mã tham chiếu thanh toán</span>
                  <input className={inputClass} value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder='VD: MomoRef...' />
                </label>
                <label className='pos-detail-field flex flex-col justify-start xl:col-span-4'>
                  <span className='text-[11px] font-semibold text-muted-foreground mb-1'>
                    {hasPrescriptionItem ? t('sale.doctorNoteRx', { defaultValue: 'Chẩn đoán / Ghi chú đơn thuốc' }) : 'Ghi chú bác sĩ'}
                  </span>
                  <input className={inputClass} value={doctorNote} onChange={(e) => setDoctorNote(e.target.value)} placeholder='Liều dùng, chẩn đoán, cảnh báo...' />
                </label>
                
                {/* Checkboxes row */}
                <div className='col-span-full flex flex-wrap gap-6 pt-3 mt-1 border-t border-border/50'>
                  <label className='inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none'>
                    <input type='checkbox' className='rounded border-border text-primary focus:ring-primary' checked={isDestroyed} onChange={(e) => setIsDestroyed(e.target.checked)} />
                    <span>Xuất hủy</span>
                  </label>
                  <label className='inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none'>
                    <input type='checkbox' className='rounded border-border text-primary focus:ring-primary' checked={isWholesale} onChange={(e) => setIsWholesale(e.target.checked)} />
                    <span>Giá bán buôn</span>
                  </label>
                  <label className='inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none'>
                    <input type='checkbox' className='rounded border-border text-primary focus:ring-primary' checked={isSampleOrder} onChange={(e) => setIsSampleOrder(e.target.checked)} />
                    <span>Tạo đơn mẫu</span>
                  </label>
                  {hasPrescriptionItem && (
                    <label className='inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none text-red-600 dark:text-red-400'>
                      <input type='checkbox' className='rounded border-red-300 text-red-600 focus:ring-red-500' checked={hasPrescriptionVerified} onChange={(e) => setHasPrescriptionVerified(e.target.checked)} />
                      <span>{t('sale.prescriptionConfirmCheckbox', { defaultValue: 'Tôi xác nhận đã kiểm tra đơn thuốc giấy hợp lệ' })}</span>
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        <div className='pos-workspace'>
          <section className='pos-workspace-panel pos-workspace-panel--products' aria-label='Tìm kiếm và giỏ hàng'>
            <div className='mb-3 flex items-center justify-between gap-3'>
              <div>
                <div className='text-sm font-semibold text-foreground'>Tìm kiếm và giỏ hàng</div>
                <div className='text-xs text-muted-foreground'>Tìm theo tên, SKU hoặc mã vạch để thêm sản phẩm nhanh vào hóa đơn.</div>
              </div>
              <div className='text-xs text-muted-foreground'>Số dòng sản phẩm: {cartItems.length}</div>
            </div>
            <div className='pos-detail-search-row'>
              <div className='pos-detail-field'>
                <input
                  ref={productSearchRef}
                  data-testid='pos-product-search-input'
                  className={inputClass}
                  value={productSearchText}
                  onChange={(e) => setProductSearchText(e.target.value)}
                  onFocus={() => productSuggestions.length && setShowProductSuggest(true)}
                  onBlur={() => setTimeout(() => setShowProductSuggest(false), 120)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleProductNameSubmit();
                    }
                    if (e.key === 'ArrowDown' && productSuggestions.length > 0) {
                      e.preventDefault();
                      setHighlightedProductIndex((current) => {
                        if (current < 0) return 0;
                        return Math.min(current + 1, productSuggestions.length - 1);
                      });
                    }
                    if (e.key === 'ArrowUp' && productSuggestions.length > 0) {
                      e.preventDefault();
                      setHighlightedProductIndex((current) => Math.max(current - 1, 0));
                    }
                  }}
                  placeholder='Tìm theo tên sản phẩm'
                />
              </div>
              <div className='pos-detail-field'>
                <input
                  ref={productCodeRef}
                  data-testid='pos-barcode-input'
                  className={inputClass}
                  value={productCodeText}
                  onChange={(e) => setProductCodeText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleProductCodeSubmit(productCodeText);
                    }
                  }}
                  placeholder='Quét hoặc nhập mã vạch / SKU'
                />
              </div>
              <AppButton data-testid='pos-product-search-button' onClick={() => void handleProductNameSubmit()} loading={isSearching}>Tìm sản phẩm</AppButton>
              <AppButton variant='outline' onClick={handleOpenScanner}>Quét mã</AppButton>
              <AppButton variant='outline' onClick={holdCurrentCart}>Giữ đơn</AppButton>
            </div>
            <div className='mt-2 text-xs text-muted-foreground'>Tìm theo tên để chọn sản phẩm, hoặc quét mã vạch/SKU để thêm nhanh.</div>

            {showProductSuggest && (
              <div className='pos-product-suggest'>
                {isLoadingProductSuggest && <div className='pos-customer-suggest-item muted'>Đang tìm...</div>}
                {!isLoadingProductSuggest && productSuggestions.length === 0 && (
                  <div className='pos-customer-suggest-item muted'>Không có sản phẩm phù hợp</div>
                )}
                {!isLoadingProductSuggest &&
                  productSuggestions.map((product, index) => (
                    <button
                      key={product.id}
                      type='button'
                      className={`pos-customer-suggest-item ${highlightedProductIndex === index ? 'bg-muted' : ''}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pickProduct(product)}
                    >
                      <span>{product.name}</span>
                      <small>{product.barcode || product.sku || '-'} | Tồn: {productAvailableMap[product.id] ?? 0}</small>
                    </button>
                  ))}
              </div>
            )}

            {productSuggestions.length > 0 && (
              <div className='pos-detail-result-strip' data-testid='pos-product-result-list'>
                {productSuggestions.slice(0, 6).map((product, index) => (
                  <button
                    key={product.id}
                    data-testid='pos-product-result-item'
                    className={`pos-result-pill ${highlightedProductIndex === index ? 'ring-2 ring-ring' : ''}`}
                    onClick={() => pickProduct(product)}
                  >
                    {product.name} ({productAvailableMap[product.id] ?? 0})
                  </button>
                ))}
              </div>
            )}

            <div className='pos-detail-table-wrap' data-testid='pos-cart'>
              {cartItems.length > 0 ? (
                <table className='pos-detail-table'>
                  <thead>
                    <tr>
                      <th className='pos-table-col--stt'>STT</th>
                      <th>Mã SP</th>
                      <th>Tên sản phẩm</th>
                      <th className='pos-table-col--unit'>ĐVT</th>
                      <th className='pos-table-col--qty'>Số lượng</th>
                      <th className='pos-table-col--money'>Giá bán</th>
                      <th className='pos-table-col--money'>Giảm giá</th>
                      <th className='pos-table-col--money'>Thành tiền</th>
                      <th className='pos-table-col--action'>Xóa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cartItems.map((item, index) => {
                      const available = productAvailableMap[item.productId];
                      const lineDiscount = total > 0 ? (discountAmount * getCartItemSubtotal(item)) / total : 0;
                      const lineTotal = Math.max(0, getCartItemSubtotal(item) - lineDiscount);
                      const stockWarning = available !== undefined && item.quantity > available;

                      return (
                        <tr key={item.productId} data-testid='pos-cart-item' className={stockWarning ? 'is-stock-warning' : ''}>
                          <td className='pos-table-col--stt'>{String(index + 1)}</td>
                          <td>{item.sku || '-'}</td>
                          <td>
                            <div className='pos-cart-product-name'>
                              <span className='pos-cart-product-name__text'>{item.name}</span>
                              {item.requiresPrescription && (
                                <span className='inline-flex items-center rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-950/30 dark:text-red-400 ml-2'>
                                  {t('sale.rxTag', { defaultValue: 'Thuốc kê đơn' })}
                                </span>
                              )}
                              {stockWarning && (
                                <span className='pos-cart-stock-warning'>
                                  Chỉ còn {available ?? 0} trong kho
                                </span>
                              )}
                              {available !== undefined && available <= 0 && (
                                <span className='pos-cart-stock-warning is-out'>Hết hàng</span>
                              )}
                            </div>
                          </td>
                          <td className='pos-table-col--unit'>Hộp</td>
                          <td>
                            <div className='pos-qty-inline'>
                              <button type='button' onClick={() => updateQuantity(item.productId, item.quantity - 1)}>-</button>
                              <input data-testid='pos-cart-quantity-input' type='number' min={1} value={item.quantity} onChange={(e) => updateQuantity(item.productId, Number(e.target.value || 1))} />
                              <button type='button' onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
                            </div>
                          </td>
                          <td className='pos-table-col--money'>{formatCurrencyVnd(item.unitPrice)}</td>
                          <td className='pos-table-col--money'>{formatCurrencyVnd(lineDiscount)}</td>
                          <td className='pos-table-col--money'>{formatCurrencyVnd(lineTotal)}</td>
                          <td className='pos-table-col--action'><button data-testid='pos-cart-remove-button' className='pos-delete' onClick={() => removeItem(item.productId)}>Xóa</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <EmptyState
                  title='Chưa có sản phẩm trong hóa đơn'
                  description='Chưa có sản phẩm trong hóa đơn. Tìm sản phẩm hoặc quét mã vạch để thêm.'
                />
              )}
            </div>
          </section>

          <section className='pos-workspace-panel pos-workspace-panel--payment' aria-label='Thanh toán'>
            <div className='pos-payment-card border border-primary/20 shadow-sm'>
              <div className='pos-payment-card__header'>
                <div>
                  <div className='pos-payment-card__eyebrow'>Thanh toán</div>
                  <div className='pos-payment-card__title'>Tổng phải thu</div>
                </div>
                <span className={`pos-payment-status ${paymentStatusClass}`}>{paymentStatusLabel}</span>
              </div>

              <div className='pos-payment-card__amount'>{formatCurrencyVnd(payableTotal)}</div>

              <div className='pos-payment-card__summary'>
                <div className='pos-payment-line'>
                  <span>Tạm tính</span>
                  <strong>{formatCurrencyVnd(total)}</strong>
                </div>
                <div className='pos-payment-line'>
                  <span>Giảm giá</span>
                  <strong>{formatCurrencyVnd(discountAmount)}</strong>
                </div>
                <div className='pos-payment-line'>
                  <span>VAT</span>
                  <strong>{formatCurrencyVnd(taxTotal)}</strong>
                </div>
                <div className='pos-payment-line'>
                  <span>Tổng thanh toán</span>
                  <strong>{formatCurrencyVnd(payableTotal)}</strong>
                </div>
              </div>

              <div className='pos-pay-methods pos-pay-methods--segmented' role='tablist' aria-label='Phương thức thanh toán'>
                {POS_PAYMENT_METHODS.filter((method) => method !== 'MOCK').map((method) => (
                  <button key={method} type='button' className={`pos-pay-btn ${paymentMethod === method ? 'is-active' : ''}`} onClick={() => setPaymentMethod(method)}>
                    {getPaymentMethodLabel(method)}
                  </button>
                ))}
              </div>

              {isCashPayment && (
                <div className='pos-payment-card__cash'>
                  <input
                    data-testid='pos-cash-received-input'
                    className={inputClass}
                    type='text'
                    inputMode='numeric'
                    value={formatMoneyInput(cashReceived)}
                    onChange={(e) => setCashReceived(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder='Khách trả (VD: 150.000)'
                  />
                  <div className='pos-payment-line'>
                    <span>Tiền thừa</span>
                    <strong>{formatCurrencyVnd(changeAmount)}</strong>
                  </div>
                  {!isCashPaymentValid && hasItems && hasValidPayableTotal && (
                    <div className='text-sm text-red-600'>Tiền khách đưa chưa đủ để thanh toán hóa đơn này.</div>
                  )}
                </div>
              )}

              {isCodPayment && (
                <div className='pos-payment-card__hint'>Khách thanh toán khi nhận hàng.</div>
              )}

              {isOnlinePayment && !shouldShowQr && (
                <div className='pos-payment-card__hint'>Thêm sản phẩm để tạo thanh toán.</div>
              )}

              {shouldShowQr && (
                <div className='pos-qr-payment'>
                  <div className='pos-qr-payment__title'>QR mô phỏng thanh toán {formatCurrencyVnd(qrAmount)}</div>
                  <img className='pos-qr-payment__image' src={qrImageUrl} alt={`QR mô phỏng ${paymentMethod}`} />
                  <div className='pos-qr-payment__reference'>Nội dung: {qrPaymentReference}</div>
                  <div className='pos-qr-payment__reference'>Quét mã sẽ đọc: Thanh toán thành công</div>
                  <label className='pos-qr-payment__confirm'>
                    <input
                      type='checkbox'
                      checked={qrPaymentConfirmed}
                      onChange={(event) => setQrPaymentConfirmed(event.target.checked)}
                    />
                    Đã quét QR thành công
                  </label>
                </div>
              )}

              <div className={`pos-flags-row ${isAdvancedOpen ? 'is-open' : 'is-collapsed'}`}>
                <label><input type='checkbox' checked={isDestroyed} onChange={(e) => setIsDestroyed(e.target.checked)} /> Xuất hủy</label>
                <label><input type='checkbox' checked={isWholesale} onChange={(e) => setIsWholesale(e.target.checked)} /> Giá bán buôn</label>
                <label><input type='checkbox' checked={isSampleOrder} onChange={(e) => setIsSampleOrder(e.target.checked)} /> Tạo đơn mẫu</label>
              </div>

              <div className='pos-main-actions pos-main-actions--payment'>
                <AppButton data-testid='pos-cart-clear-button' variant='outline' onClick={() => setConfirmClear(true)}>Xóa giỏ hàng</AppButton>
                <AppButton
                  data-testid='pos-submit-sale-button'
                  onClick={() => void submitSale()}
                  loading={isSubmitting}
                  disabled={!canSubmitSale}
                >
                  {isSubmitting ? 'Đang xử lý...' : 'Lưu & In hóa đơn F7'}
                </AppButton>
              </div>
              {!canSubmitSale && submitDisabledReason && (
                <div className='rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground'>
                  Chưa thể lưu hóa đơn: {submitDisabledReason}
                </div>
              )}
            </div>
          </section>
        </div>

        {heldCarts.length > 0 && (
          <div className='pos-held-list'>
            {heldCarts.map((held) => (
              <div key={held.id} className='pos-held-item'>
                <span>{held.name}</span>
                <button onClick={() => restoreHeldCart(held.id)}>Mở</button>
                <button onClick={() => removeHeldCart(held.id)}>Xóa</button>
              </div>
            ))}
          </div>
        )}

        {saleError && <div data-testid='pos-sale-error-message' className='text-sm text-red-600'>{saleError}</div>}
        {saleSuccess && (
          <div data-testid='pos-sale-success-message' className='rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-700 dark:text-sky-300'>
            {t('sale.saleSuccess')}
            <div data-testid='pos-created-order-code'>{t('sale.orderCode')}: {saleSuccess.orderId || '-'}</div>
            <div className='mt-2 flex flex-wrap gap-3'>
              {saleSuccess.receiptId && (
                <Link data-testid='pos-view-receipt-button' className='underline' to={`/pos/receipts/${saleSuccess.receiptId}`}>
                  Xem/In hóa đơn
                </Link>
              )}
              <button type='button' className='underline' onClick={() => resetCurrentCartState()}>
                Tạo hóa đơn mới
              </button>
            </div>
          </div>
        )}
      </AppCard>

      {showQuickCustomerForm && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'>
          <div className='w-full max-w-md rounded-2xl bg-background p-5 shadow-xl'>
            <div className='mb-4'>
              <div className='text-base font-semibold text-foreground'>Tạo khách nhanh</div>
              <div className='text-sm text-muted-foreground'>Tạo nhanh khách hàng mới ngay tại quầy từ tên và số điện thoại.</div>
            </div>
            <div className='space-y-3'>
              <label className='pos-detail-field'>
                <span>Tên khách hàng</span>
                <input
                  className={inputClass}
                  value={quickCustomerName}
                  onChange={(e) => setQuickCustomerName(e.target.value)}
                  placeholder='Nhập tên khách hàng'
                />
              </label>
              <label className='pos-detail-field'>
                <span>Số điện thoại</span>
                <input
                  className={inputClass}
                  value={quickCustomerPhone}
                  onChange={(e) => setQuickCustomerPhone(e.target.value)}
                  placeholder='Nhập số điện thoại'
                />
              </label>
            </div>
            <div className='mt-5 flex justify-end gap-3'>
              <AppButton
                variant='outline'
                onClick={() => {
                  setShowQuickCustomerForm(false);
                  setQuickCustomerName('');
                  setQuickCustomerPhone('');
                }}
              >
                Đóng
              </AppButton>
              <AppButton onClick={() => void createQuickCustomer()} loading={isCreatingQuickCustomer}>
                Tạo khách nhanh
              </AppButton>
            </div>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleDetectedBarcode}
      />

      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          clearCart();
          setConfirmClear(false);
        }}
        title={t('sale.confirmClearTitle')}
        description={t('sale.confirmClearDescription')}
        cancelText={t('sale.confirmClearCancel')}
        confirmText={t('sale.confirmClearConfirm')}
      />
    </div>
  );
};

export default POSPage;

