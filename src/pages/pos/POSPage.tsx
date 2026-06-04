import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppButton, AppCard, ConfirmDialog, EmptyState } from '@components/common';
import { catalogService } from '@services/catalog/catalog.service';
import { inventoryApi, posApi } from '@services/operation/operation.api';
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

type PosCartItem = {
  productId: string;
  sku?: string;
  barcode?: string;
  name: string;
  unitPrice: number;
  quantity: number;
  availableQuantity?: number;
  subtotal: number;
};

type UiPaymentMethod = 'CASH' | 'COD' | 'MOMO' | 'VNPAY' | 'ZALOPAY' | 'MOCK';

type HeldPosCart = {
  id: string;
  name: string;
  customerName: string;
  customerPhone: string;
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
};

const POS_HELD_CARTS_KEY = 'pharmplus_pos_held_carts_v1';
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

const POSPage: React.FC = () => {
  const { t } = useTranslation('pos');
  const navigate = useNavigate();
  const { push } = useToast();
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [barcode, setBarcode] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<PosCartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<UiPaymentMethod>('CASH');
  const [cashReceived, setCashReceived] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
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
  const [showProductSuggest, setShowProductSuggest] = useState(false);
  const [isLoadingProductSuggest, setIsLoadingProductSuggest] = useState(false);
  const [discountType, setDiscountType] = useState<'AMOUNT' | 'PERCENT'>('AMOUNT');
  const [discountValue, setDiscountValue] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [heldCarts, setHeldCarts] = useState<HeldPosCart[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saleError, setSaleError] = useState('');
  const [saleSuccess, setSaleSuccess] = useState<{ receiptId?: string; orderId?: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [productAvailableMap, setProductAvailableMap] = useState<Record<string, number>>({});

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const total = useMemo(() => cartItems.reduce((sum, item) => sum + item.subtotal, 0), [cartItems]);
  const totalQuantity = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);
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

  const changeAmount = useMemo(() => {
    if (paymentMethod !== 'CASH') return 0;
    const cash = cashReceivedAmount;
    return Math.max(0, cash - payableTotal);
  }, [cashReceivedAmount, paymentMethod, payableTotal]);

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

  const searchProducts = async () => {
    try {
      setIsSearching(true);
      const data = await catalogService.getProducts({
        page: 1,
        limit: 20,
        search: query || undefined,
        barcode: barcode || undefined,
      });
      const rawItems = data.items;
      if (!selectedWarehouseId) {
        setResults(rawItems);
        return;
      }

      const stockChecks = await Promise.all(
        rawItems.map(async (product) => {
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
            if (error?.response?.status === 403) {
              return { productId: product.id, available: null as number | null };
            }
            throw error;
          }
        }),
      );

      const nextAvailableMap: Record<string, number> = {};
      const hasInventoryPermission = stockChecks.some((entry) => entry.available !== null);
      stockChecks.forEach((entry) => {
        if (entry.available !== null) nextAvailableMap[entry.productId] = entry.available;
      });
      setProductAvailableMap(nextAvailableMap);
      setResults(hasInventoryPermission ? rawItems.filter((product) => (nextAvailableMap[product.id] || 0) > 0) : rawItems);
    } catch (error) {
      push(getErrorMessage(error), 'error');
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    loadHeldCarts();
  }, []);

  useEffect(() => {
    let active = true;
    const q = query.trim();
    const b = barcode.trim();
    if (!q && !b) {
      setShowProductSuggest(false);
      setResults([]);
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoadingProductSuggest(true);
        const data = await catalogService.getProducts({
          page: 1,
          limit: 8,
          search: q || undefined,
          barcode: b || undefined,
        });
        const rawItems = data.items;
        if (!selectedWarehouseId) {
          if (!active) return;
          setResults(rawItems);
          setShowProductSuggest(true);
          return;
        }

        const stockChecks = await Promise.all(
          rawItems.map(async (product) => {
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
              if (error?.response?.status === 403) {
                return { productId: product.id, available: null as number | null };
              }
              throw error;
            }
          }),
        );

        const nextAvailableMap: Record<string, number> = {};
        const hasInventoryPermission = stockChecks.some((entry) => entry.available !== null);
        stockChecks.forEach((entry) => {
          if (entry.available !== null) nextAvailableMap[entry.productId] = entry.available;
        });
        if (!active) return;
        setProductAvailableMap((prev) => ({ ...prev, ...nextAvailableMap }));
        setResults(hasInventoryPermission ? rawItems.filter((product) => (nextAvailableMap[product.id] || 0) > 0) : rawItems);
        setShowProductSuggest(true);
      } catch {
        if (!active) return;
        setResults([]);
        setShowProductSuggest(true);
      } finally {
        if (active) setIsLoadingProductSuggest(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, barcode, selectedWarehouseId]);

  useEffect(() => {
    let active = true;
    const keyword = customerName.trim().toLowerCase();

    if (!keyword) {
      setCustomerSuggestions([]);
      setShowCustomerSuggest(false);
      setSelectedCustomerId(undefined);
      return () => {
        active = false;
      };
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoadingCustomerSuggest(true);
        const res = await userApi.list({ page: 1, limit: 20, search: customerName.trim() });
        const apiItems = (res.items || []).filter(
          (u) => (u.roleCode === 'CUSTOMER' || u.role === 'CUSTOMER' || !u.roleCode) && (u.fullName || u.name || u.phone),
        );
        if (!active) return;
        setCustomerSuggestions(apiItems.slice(0, 8));
        setShowCustomerSuggest(true);
      } catch {
        if (!active) return;
        setCustomerSuggestions([]);
        setShowCustomerSuggest(true);
      } finally {
        if (active) setIsLoadingCustomerSuggest(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerName]);

  const pickCustomer = (user: AdminUser) => {
    setSelectedCustomerId(user.id);
    setCustomerName(user.fullName || user.name || '');
    setCustomerPhone(user.phone || '');
    setShowCustomerSuggest(false);
  };

  const addProduct = (product: Product) => {
    const available = productAvailableMap[product.id];
    if (available !== undefined && available <= 0) {
      push('Sản phẩm da het hang tai kho dang chon.', 'error');
      return;
    }
    setCartItems((prev) => {
      const found = prev.find((item) => item.productId === product.id);
      if (found) {
        if (available !== undefined && found.quantity >= available) {
          push(`Số lượng toi da co the ban: ${available}`, 'error');
          return prev;
        }
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.unitPrice }
            : item,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          barcode: product.barcode,
          name: product.name,
          unitPrice: Number(product.basePrice || 0),
          quantity: 1,
          subtotal: Number(product.basePrice || 0),
        },
      ];
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const validQty = Math.max(1, quantity);
    const available = productAvailableMap[productId];
    const nextQty = available !== undefined ? Math.min(validQty, Math.max(available, 1)) : validQty;
    if (available !== undefined && validQty > available) {
      push(`Số lượng toi da co the ban: ${available}`, 'error');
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

  const resetCurrentCartState = () => {
    setCartItems([]);
    setPaymentMethod('CASH');
    setCashReceived('');
    setCustomerName('');
    setCustomerPhone('');
    setDoctorName('');
    setDoctorNote('');
    setManualOrderNo('');
    setLoyaltyPoints('0');
    setTaxPercent('0');
    setSaleChannel('OFFLINE_COUNTER');
    setPriceTier('RETAIL');
    setPaymentReference('');
    setIsWholesale(false);
    setIsSampleOrder(false);
    setIsDestroyed(false);
    setSelectedCustomerId(undefined);
    setCustomerSuggestions([]);
    setShowCustomerSuggest(false);
    setDiscountType('AMOUNT');
    setDiscountValue('');
    setOrderNote('');
  };

  const pickProduct = (product: Product) => {
    setQuery(product.name || '');
    setBarcode(product.barcode || product.sku || '');
    addProduct(product);
    setShowProductSuggest(false);
  };

  const holdCurrentCart = () => {
    if (cartItems.length === 0) {
      push(t('sale.validationEmptyCart'), 'error');
      return;
    }
    const next: HeldPosCart[] = [
      {
        id: crypto.randomUUID(),
        name: `Don tam ${heldCarts.length + 1}`,
        customerName,
        customerPhone,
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
    setSelectedCustomerId(undefined);
    setPaymentMethod(asUiPaymentMethod(found.paymentMethod));
    setCashReceived(found.cashReceived);
    setDiscountType(found.discountType);
    setDiscountValue(found.discountValue);
    setOrderNote(found.note);
    saveHeldCarts(heldCarts.filter((item) => item.id !== id));
  };

  const removeHeldCart = (id: string) => {
    saveHeldCarts(heldCarts.filter((item) => item.id !== id));
  };

  const ensureCustomerUserId = async (): Promise<string | undefined> => {
    const normalizedPhone = customerPhone.replace(/\D/g, '');
    if (!normalizedPhone) return undefined;

    const customerEmail = `pos-${normalizedPhone}@customer.local`;
    const customerUsername = `pos_${normalizedPhone}`;
    const fallbackName = customerName.trim() || `Khach ${normalizedPhone}`;

    const existing = await userApi.list({ page: 1, limit: 20, search: customerEmail });
    const matched = existing.items.find((user) => user.email?.toLowerCase() === customerEmail.toLowerCase());
    if (matched?.id) return matched.id;

    const created = await userApi.create({
      username: customerUsername,
      email: customerEmail,
      fullName: fallbackName,
      phone: normalizedPhone,
      password: 'Pos@123456',
      roleCode: 'CUSTOMER',
      status: 'ACTIVE',
    });

    return created.id;
  };

  const submitSale = async () => {
    setSaleError('');
    setSaleSuccess(null);

    if (!selectedBranchId || !selectedWarehouseId) {
      setSaleError(t('sale.validationMissingContext'));
      return;
    }
    if (cartItems.length === 0) {
      setSaleError(t('sale.validationEmptyCart'));
      return;
    }
    if (paymentMethod === 'CASH' && cashReceivedAmount < payableTotal) {
      setSaleError(t('sale.validationNotEnoughCash'));
      return;
    }

    try {
      setIsSubmitting(true);
      const customerUserId = await ensureCustomerUserId();
      const meta = {
        doctorName,
        doctorNote,
        manualOrderNo,
        loyaltyPoints: Number(loyaltyPoints || 0),
        taxPercent: Number(taxPercent || 0),
        saleChannel,
        priceTier,
        paymentReference,
        flags: {
          isWholesale,
          isSampleOrder,
          isDestroyed,
        },
      };
      const payload = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        paymentMethod: mapPaymentMethodToBackend(paymentMethod),
        customerUserId: selectedCustomerId || customerUserId,
        discountTotal: discountAmount,
        taxTotal,
        amountPaid: paymentMethod === 'CASH' ? cashReceivedAmount : payableTotal,
        note: JSON.stringify({
          freeText: orderNote || '',
          ...meta,
        }),
      };
      const result = await posApi.submit(payload);
      setSaleSuccess({ receiptId: result.receiptId, orderId: result.id });
      resetCurrentCartState();
      push(t('sale.submitSuccessToast'), 'success');
    } catch (error) {
      const message = getErrorMessage(error);
      const normalized = (message || '').toLowerCase();
      if (normalized.includes('no open pos session')) {
        const shiftMessage = 'Chưa mở ca bán. Vui lòng mở ca trước khi bán hàng.';
        setSaleError(shiftMessage);
        push('Chuyen sang man hinh ca ban de mo ca.', 'info');
        navigate(ROUTE_PATHS.POS_SHIFT);
      } else {
        setSaleError(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!selectedBranchId || !selectedWarehouseId) {
    return (
      <div data-testid='pos-sale-page' className='space-y-4'>
        <EmptyState title={t('sale.emptyBranchWarehouse')} description={t('sale.emptyBranchWarehouseDesc')} />
      </div>
    );
  }

  return (
    <div data-testid='pos-sale-page' className='pos-detail-page'>
      <div className='pos-detail-topbar'>
        <div className='pos-detail-tab is-active'>Hóa đơn 1</div>
        <button className='pos-detail-tab-add' onClick={resetCurrentCartState}>+</button>
      </div>

      <AppCard className='pos-detail-shell'>
        <div className='pos-detail-form-grid'>
          <label className='pos-detail-field pos-customer-field'>
            <span>Tìm khách hàng</span>
            <input
              className={inputClass}
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setSelectedCustomerId(undefined);
              }}
              onFocus={() => customerSuggestions.length && setShowCustomerSuggest(true)}
              onBlur={() => setTimeout(() => setShowCustomerSuggest(false), 120)}
            />
            {showCustomerSuggest && (
              <div className='pos-customer-suggest'>
                {isLoadingCustomerSuggest && <div className='pos-customer-suggest-item muted'>Đang tìm...</div>}
                {!isLoadingCustomerSuggest && customerSuggestions.length === 0 && (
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
                      <span>{user.fullName || user.name || 'Khach le'}</span>
                      <small>{user.phone || '-'}</small>
                    </button>
                  ))}
              </div>
            )}
          </label>
          <label className='pos-detail-field small'><span>Diem</span><input className={inputClass} value='1' readOnly /></label>
          <label className='pos-detail-field'><span>Diem</span><input className={inputClass} value={loyaltyPoints} onChange={(e) => setLoyaltyPoints(e.target.value)} /></label>
          <label className='pos-detail-field'><span>Số phiếu</span><input className={inputClass} value={manualOrderNo || saleSuccess?.orderId || ''} onChange={(e) => setManualOrderNo(e.target.value)} /></label>
          <label className='pos-detail-field'><span>Ngày bán</span><input className={inputClass} value={new Date().toLocaleString('vi-VN')} readOnly /></label>
          <label className='pos-detail-field'><span>HTTT</span><input className={inputClass} value={paymentMethod} readOnly /></label>
          <label className='pos-detail-field'><span>Nguoi ban</span><input className={inputClass} value='Duoc si POS' readOnly /></label>
        </div>
        <div className='pos-detail-form-grid' style={{ marginTop: 8 }}>
          <label className='pos-detail-field'><span>Bác sĩ kê đơn</span><input className={inputClass} value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder='Nhập tên bác sĩ' /></label>
          <label className='pos-detail-field'><span>Loai gia</span>
            <select className={inputClass} value={priceTier} onChange={(e) => setPriceTier(e.target.value)}>
              <option value='RETAIL'>Bán lẻ</option>
              <option value='WHOLESALE'>Bán buôn</option>
              <option value='INSURANCE'>Bao hiem</option>
            </select>
          </label>
          <label className='pos-detail-field'><span>Kenh ban</span>
            <select className={inputClass} value={saleChannel} onChange={(e) => setSaleChannel(e.target.value)}>
              <option value='OFFLINE_COUNTER'>Tại quầy</option>
              <option value='PHONE_ORDER'>Điện thoại</option>
              <option value='SOCIAL_CHAT'>Zalo/Facebook</option>
            </select>
          </label>
          <label className='pos-detail-field'><span>VAT %</span><input className={inputClass} type='number' min={0} value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} /></label>
          <label className='pos-detail-field'><span>Mã tham chiếu TT</span><input className={inputClass} value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder='VD: MomoRef...' /></label>
          <label className='pos-detail-field'><span>Chi dan / ghi chu BS</span><input className={inputClass} value={doctorNote} onChange={(e) => setDoctorNote(e.target.value)} placeholder='Lieu dung, canh bao...' /></label>
        </div>

        <div className='pos-detail-search-row'>
          <div className='pos-detail-field'>
            <input
              ref={searchRef}
              data-testid='pos-product-search-input'
              className={inputClass}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => results.length && setShowProductSuggest(true)}
              onBlur={() => setTimeout(() => setShowProductSuggest(false), 120)}
              onKeyDown={(e) => e.key === 'Enter' && void searchProducts()}
              placeholder='Tìm kiếm sản phẩm (F3)'
            />
          </div>
          <div className='pos-detail-field'>
            <input
              data-testid='pos-barcode-input'
              className={inputClass}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onFocus={() => results.length && setShowProductSuggest(true)}
              onBlur={() => setTimeout(() => setShowProductSuggest(false), 120)}
              onKeyDown={(e) => e.key === 'Enter' && void searchProducts()}
              placeholder='Mã vạch / SKU'
            />
          </div>
          <input className={inputClass} value={cartItems[0]?.quantity || 1} readOnly />
          <input className={inputClass} value={cartItems[0]?.unitPrice || ''} readOnly />
          <AppButton data-testid='pos-product-search-button' onClick={() => void searchProducts()} loading={isSearching}>Tìm đơn thuốc</AppButton>
          <AppButton variant='outline' onClick={holdCurrentCart}>Giu don</AppButton>
        </div>

        {showProductSuggest && (
          <div className='pos-product-suggest'>
            {isLoadingProductSuggest && <div className='pos-customer-suggest-item muted'>Đang tìm...</div>}
            {!isLoadingProductSuggest && results.length === 0 && (
              <div className='pos-customer-suggest-item muted'>Không có sản phẩm phù hợp</div>
            )}
            {!isLoadingProductSuggest &&
              results.map((product) => (
                <button
                  key={product.id}
                  type='button'
                  className='pos-customer-suggest-item'
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pickProduct(product)}
                >
                  <span>{product.name}</span>
                  <small>{product.barcode || product.sku || '-'} | Tồn: {productAvailableMap[product.id] ?? 0}</small>
                </button>
              ))}
          </div>
        )}

        {results.length > 0 && (
          <div className='pos-detail-result-strip' data-testid='pos-product-result-list'>
            {results.slice(0, 6).map((product) => (
              <button key={product.id} data-testid='pos-product-result-item' className='pos-result-pill' onClick={() => addProduct(product)}>
                {product.name} ({productAvailableMap[product.id] ?? 0})
              </button>
            ))}
          </div>
        )}

        <div className='pos-detail-table-wrap' data-testid='pos-cart'>
          <table className='pos-detail-table'>
            <thead>
              <tr>
                <th>Mã SP</th>
                <th>Tên sản phẩm</th>
                <th>DVT</th>
                <th>Số lượng</th>
                <th>Gia ban</th>
                <th>Tổng tien</th>
                <th>%CK</th>
                <th>Chiet khau</th>
                <th>Con lai</th>
                <th>Xóa</th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item) => (
                <tr key={item.productId} data-testid='pos-cart-item'>
                  <td>{item.sku || '-'}</td>
                  <td>{item.name}</td>
                  <td>Hop</td>
                  <td>
                    <div className='pos-qty-inline'>
                      <button type='button' onClick={() => updateQuantity(item.productId, item.quantity - 1)}>-</button>
                      <input data-testid='pos-cart-quantity-input' type='number' min={1} value={item.quantity} onChange={(e) => updateQuantity(item.productId, Number(e.target.value || 1))} />
                      <button type='button' onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
                    </div>
                  </td>
                  <td>{formatCurrencyVnd(item.unitPrice)}</td>
                  <td>{formatCurrencyVnd(item.subtotal)}</td>
                  <td>{discountType === 'PERCENT' ? discountValue || 0 : 0}</td>
                  <td>{formatCurrencyVnd(discountType === 'AMOUNT' ? Number(discountValue || 0) : (item.subtotal * Number(discountValue || 0)) / 100)}</td>
                  <td>{formatCurrencyVnd(Math.max(0, item.subtotal - (discountType === 'AMOUNT' ? Number(discountValue || 0) : (item.subtotal * Number(discountValue || 0)) / 100)))}</td>
                  <td><button data-testid='pos-cart-remove-button' className='pos-delete' onClick={() => removeItem(item.productId)}>Xóa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className='pos-detail-bottom'>
          <div className='pos-bottom-fields'>
            <input className={inputClass} placeholder='Chiet khau / ghi chu' value={orderNote} onChange={(e) => setOrderNote(e.target.value)} />
            <div className='pos-summary-box'>Tổng tien: {formatCurrencyVnd(total)}</div>
            <div className='pos-summary-box'>Giam: {formatCurrencyVnd(discountAmount)}</div>
            <div className='pos-summary-box'>VAT: {formatCurrencyVnd(taxTotal)}</div>
            <div className='pos-summary-box strong'>Tiền phải thu: {formatCurrencyVnd(payableTotal)}</div>
            <input
              data-testid='pos-cash-received-input'
              className={inputClass}
              type='text'
              inputMode='numeric'
              value={formatMoneyInput(cashReceived)}
              onChange={(e) => setCashReceived(e.target.value.replace(/[^\d]/g, ''))}
              placeholder='Khach dua (VD: 1.000.000)'
            />
            <div data-testid='pos-change-amount' className='pos-summary-box'>Tiền thừa: {formatCurrencyVnd(changeAmount)}</div>
          </div>

          <div className='pos-flags-row'>
            <label><input type='checkbox' checked={isDestroyed} onChange={(e) => setIsDestroyed(e.target.checked)} /> Xuat huy</label>
            <label><input type='checkbox' checked={isWholesale} onChange={(e) => setIsWholesale(e.target.checked)} /> Gia ban buon</label>
            <label><input type='checkbox' checked={isSampleOrder} onChange={(e) => setIsSampleOrder(e.target.checked)} /> Tao don mau</label>
          </div>

          <div className='pos-bottom-actions'>
            <div className='pos-pay-methods'>
              {['CASH', 'COD', 'MOMO', 'VNPAY', 'ZALOPAY', 'MOCK'].map((method) => (
                <button key={method} type='button' className={`pos-pay-btn ${paymentMethod === method ? 'is-active' : ''}`} onClick={() => setPaymentMethod(method)}>
                  {method}
                </button>
              ))}
            </div>
            <div className='pos-main-actions'>
              <AppButton data-testid='pos-cart-clear-button' variant='outline' onClick={() => setConfirmClear(true)}>Xóa giỏ</AppButton>
              <AppButton data-testid='pos-submit-sale-button' onClick={() => void submitSale()} loading={isSubmitting}>Lưu & In (F7)</AppButton>
            </div>
          </div>
        </div>

        {heldCarts.length > 0 && (
          <div className='pos-held-list'>
            {heldCarts.map((held) => (
              <div key={held.id} className='pos-held-item'>
                <span>{held.name}</span>
                <button onClick={() => restoreHeldCart(held.id)}>Mo</button>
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
            {saleSuccess.receiptId && <Link data-testid='pos-view-receipt-button' className='underline' to={`/pos/receipts/${saleSuccess.receiptId}`}>{t('sale.viewReceipt')}</Link>}
          </div>
        )}
      </AppCard>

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
