import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppButton, AppCard, ConfirmDialog, EmptyState } from '@components/common';
import { catalogService } from '@services/catalog/catalog.service';
import { inventoryApi, posApi } from '@services/operation/operation.api';
import { userApi } from '@/api/user.api';
import type { Product } from '@services/catalog/catalog.types';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useBranchContext } from '@hooks/useBranchContext';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import '@styles/pos/sale.css';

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

type HeldPosCart = {
  id: string;
  name: string;
  customerName: string;
  customerPhone: string;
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

const POSPage: React.FC = () => {
  const { t } = useTranslation('pos');
  const { push } = useToast();
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [barcode, setBarcode] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<PosCartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [cashReceived, setCashReceived] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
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

  const changeAmount = useMemo(() => {
    if (paymentMethod !== 'CASH') return 0;
    const cash = Number(cashReceived || 0);
    return Math.max(0, cash - finalTotal);
  }, [cashReceived, paymentMethod, finalTotal]);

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
          const inv = await inventoryApi.list({
            page: 1,
            limit: 100,
            warehouseId: selectedWarehouseId,
            productId: product.id,
          });
          const available = (inv.items || []).reduce((sum, row) => sum + Number(row.availableQuantity ?? row.quantity ?? 0), 0);
          return { productId: product.id, available };
        }),
      );

      const nextAvailableMap: Record<string, number> = {};
      stockChecks.forEach((entry) => {
        nextAvailableMap[entry.productId] = entry.available;
      });
      setProductAvailableMap(nextAvailableMap);
      setResults(rawItems.filter((product) => (nextAvailableMap[product.id] || 0) > 0));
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

  const addProduct = (product: Product) => {
    const available = productAvailableMap[product.id];
    if (available !== undefined && available <= 0) {
      push('San pham da het hang tai kho dang chon.', 'error');
      return;
    }
    setCartItems((prev) => {
      const found = prev.find((item) => item.productId === product.id);
      if (found) {
        if (available !== undefined && found.quantity >= available) {
          push(`So luong toi da co the ban: ${available}`, 'error');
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
      push(`So luong toi da co the ban: ${available}`, 'error');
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
    setDiscountType('AMOUNT');
    setDiscountValue('');
    setOrderNote('');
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
    push('Da luu don tam.', 'success');
  };

  const restoreHeldCart = (id: string) => {
    const found = heldCarts.find((item) => item.id === id);
    if (!found) return;
    setCartItems(found.items);
    setCustomerName(found.customerName);
    setCustomerPhone(found.customerPhone);
    setPaymentMethod(found.paymentMethod);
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
    if (paymentMethod === 'CASH' && Number(cashReceived || 0) < finalTotal) {
      setSaleError(t('sale.validationNotEnoughCash'));
      return;
    }

    try {
      setIsSubmitting(true);
      const customerUserId = await ensureCustomerUserId();
      const payload = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        paymentMethod,
        customerUserId,
        discountAmount,
        note: orderNote || undefined,
      };
      const result = await posApi.submit(payload);
      setSaleSuccess({ receiptId: result.receiptId, orderId: result.id });
      resetCurrentCartState();
      push(t('sale.submitSuccessToast'), 'success');
    } catch (error) {
      const message = getErrorMessage(error);
      setSaleError(message);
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
    <div data-testid='pos-sale-page' className='space-y-5 pos-sale-page'>
      <h1 className='text-3xl font-bold text-foreground'>{t('sale.title')}</h1>
      <AppCard className='p-4'>
        <div className='flex flex-wrap items-center gap-2'>
          <AppButton variant='outline' size='sm' onClick={resetCurrentCartState}>
            Don moi
          </AppButton>
          <AppButton variant='outline' size='sm' onClick={holdCurrentCart}>
            Giu don tam
          </AppButton>
          <span className='text-xs text-muted-foreground'>Don tam: {heldCarts.length}</span>
        </div>
        {heldCarts.length > 0 && (
          <div className='mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
            {heldCarts.map((held) => (
              <div key={held.id} className='rounded-lg border border-border p-2 text-xs'>
                <p className='font-semibold text-foreground'>{held.name}</p>
                <p className='text-muted-foreground'>{held.customerName || 'Khach le'} - {held.items.length} SP</p>
                <div className='mt-2 flex gap-2'>
                  <AppButton size='sm' onClick={() => restoreHeldCart(held.id)}>Mo</AppButton>
                  <AppButton size='sm' variant='outline' onClick={() => removeHeldCart(held.id)}>Xoa</AppButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </AppCard>
      <div className='grid grid-cols-1 gap-5 lg:grid-cols-2'>
        <AppCard className='space-y-4 p-5 pos-sale-card'>
          <h2 className='text-lg font-semibold text-foreground'>{t('sale.searchTitle')}</h2>
          <div className='space-y-3'>
            <input
              ref={searchRef}
              data-testid='pos-product-search-input'
              className={inputClass}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void searchProducts()}
              placeholder={t('sale.searchByName')}
            />
            <input
              data-testid='pos-barcode-input'
              className={inputClass}
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void searchProducts()}
              placeholder={t('sale.searchByBarcode')}
            />
          </div>
          <div className='pt-1'>
            <AppButton data-testid='pos-product-search-button' onClick={() => void searchProducts()} loading={isSearching} className='min-w-[110px]'>
              {t('sale.search')}
            </AppButton>
          </div>

          <div className='pos-sale-table-wrap' data-testid='pos-product-result-list'>
            <table className='pos-sale-table'>
              <thead>
                <tr>
                  <th>Ten SP</th>
                  <th>SKU</th>
                  <th>Ton</th>
                  <th>Them</th>
                </tr>
              </thead>
              <tbody>
                {results.map((product) => (
                  <tr key={product.id} data-testid='pos-product-result-item'>
                    <td>{product.name}</td>
                    <td>{product.sku || '-'}</td>
                    <td data-testid='pos-stock-status'>{productAvailableMap[product.id] ?? 0}</td>
                    <td>
                      <AppButton data-testid='pos-add-product-button' size='sm' onClick={() => addProduct(product)}>
                        {t('sale.add')}
                      </AppButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AppCard>

        <AppCard className='space-y-4 p-5 pos-sale-card'>
          <h2 className='text-lg font-semibold text-foreground'>{t('sale.cart')}</h2>
          <div className='pos-sale-table-wrap' data-testid='pos-cart'>
            <table className='pos-sale-table'>
              <thead>
                <tr>
                  <th>Ten SP</th>
                  <th>SL</th>
                  <th>Don gia</th>
                  <th>Thanh tien</th>
                  <th>Xoa</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item) => (
                  <tr key={item.productId} data-testid='pos-cart-item'>
                    <td>{item.name}</td>
                    <td>
                      <div className='col-span-2 flex items-center gap-1'>
                        <button type='button' className='rounded border border-border px-2 py-1 text-sm' onClick={() => updateQuantity(item.productId, item.quantity - 1)}>-</button>
                        <input
                          data-testid='pos-cart-quantity-input'
                          className='w-14 rounded-lg border border-border bg-card text-foreground px-2 py-1.5 text-center text-sm'
                          type='number'
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.productId, Number(e.target.value || 1))}
                        />
                        <button type='button' className='rounded border border-border px-2 py-1 text-sm' onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
                      </div>
                    </td>
                    <td>{formatCurrencyVnd(item.unitPrice)}</td>
                    <td>{formatCurrencyVnd(item.subtotal)}</td>
                    <td>
                      <button data-testid='pos-cart-remove-button' className='text-sm font-medium text-red-600 hover:text-red-700' onClick={() => removeItem(item.productId)}>
                        {t('actions.delete', { ns: 'common' })}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className='space-y-1.5 pt-1'>
            <div data-testid='pos-cart-subtotal' className='text-sm text-muted-foreground'>
              {t('sale.quantity')}: {totalQuantity}
            </div>
            <div data-testid='pos-cart-total' className='text-2xl font-bold text-primary'>
              {t('sale.total')}: {formatCurrencyVnd(total)}
            </div>
            <div className='text-sm text-foreground'>Giam gia: {formatCurrencyVnd(discountAmount)}</div>
            <div className='text-2xl font-bold text-primary'>Can thanh toan: {formatCurrencyVnd(finalTotal)}</div>
          </div>

          <div className='space-y-3'>
            <input
              data-testid='pos-customer-name-input'
              className={inputClass}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t('sale.customerName')}
            />
            <input
              data-testid='pos-customer-phone-input'
              className={inputClass}
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder={t('sale.customerPhone')}
            />
            <div className='grid grid-cols-2 gap-2'>
              {['CASH', 'COD', 'MOMO', 'VNPAY', 'ZALOPAY', 'MOCK'].map((method) => (
                <button
                  key={method}
                  type='button'
                  className={`rounded-xl border px-3 py-2 text-sm ${paymentMethod === method ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground'}`}
                  onClick={() => setPaymentMethod(method)}
                >
                  {method}
                </button>
              ))}
            </div>

            <div className='grid grid-cols-3 gap-2'>
              <select className={inputClass} value={discountType} onChange={(e) => setDiscountType(e.target.value as 'AMOUNT' | 'PERCENT')}>
                <option value='AMOUNT'>Giam tien</option>
                <option value='PERCENT'>Giam %</option>
              </select>
              <input className={inputClass} type='number' min={0} value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder='Gia tri giam' />
              <input className={inputClass} value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder='Ghi chu don' />
            </div>

            {paymentMethod === 'CASH' && (
              <>
                <input
                  data-testid='pos-cash-received-input'
                  className={inputClass}
                  type='number'
                  min={0}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={t('sale.cashReceived')}
                />
                <div data-testid='pos-change-amount' className='text-sm text-foreground'>
                  {t('sale.changeAmount')}: {formatCurrencyVnd(changeAmount)}
                </div>
              </>
            )}
          </div>

          <div data-testid='pos-payment-status' className='text-xs text-muted-foreground'>
            {t('sale.paymentStatusHint')}
          </div>

          <div className='flex flex-wrap gap-3 pt-1'>
            <AppButton data-testid='pos-cart-clear-button' variant='outline' className='min-w-[120px]' onClick={() => setConfirmClear(true)}>
              {t('sale.clearCart')}
            </AppButton>
            <AppButton data-testid='pos-submit-sale-button' className='min-w-[170px]' onClick={() => void submitSale()} loading={isSubmitting}>
              {t('sale.submitSale')}
            </AppButton>
          </div>
          {saleError && <div data-testid='pos-sale-error-message' className='text-sm text-red-600'>{saleError}</div>}
          {saleSuccess && (
            <div data-testid='pos-sale-success-message' className='rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm text-sky-700 dark:text-sky-300'>
              {t('sale.saleSuccess')}
              <div data-testid='pos-created-order-code'>{t('sale.orderCode')}: {saleSuccess.orderId || '-'}</div>
              {saleSuccess.receiptId && (
                <Link data-testid='pos-view-receipt-button' className='underline' to={`/pos/receipts/${saleSuccess.receiptId}`}>
                  {t('sale.viewReceipt')}
                </Link>
              )}
            </div>
          )}
        </AppCard>
      </div>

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
