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

  const changeAmount = useMemo(() => {
    if (paymentMethod !== 'CASH') return 0;
    const cash = Number(cashReceived || 0);
    return Math.max(0, cash - total);
  }, [cashReceived, paymentMethod, total]);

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
    if (paymentMethod === 'CASH' && Number(cashReceived || 0) < total) {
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
      };
      const result = await posApi.submit(payload);
      setSaleSuccess({ receiptId: result.receiptId, orderId: result.id });
      setCartItems([]);
      setCashReceived('');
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
    <div data-testid='pos-sale-page' className='space-y-5'>
      <h1 className='text-3xl font-bold text-foreground'>{t('sale.title')}</h1>
      <div className='grid grid-cols-1 gap-5 lg:grid-cols-2'>
        <AppCard className='space-y-4 p-5'>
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

          <div data-testid='pos-product-result-list' className='space-y-2.5 pt-1'>
            {results.map((product) => (
              <div key={product.id} data-testid='pos-product-result-item' className='flex items-center justify-between rounded-xl border border-border bg-card p-3'>
                <div>
                  <div className='font-medium text-foreground'>{product.name}</div>
                  <div className='text-xs text-muted-foreground'>{product.sku || '-'}</div>
                  <div data-testid='pos-stock-status' className='text-xs text-muted-foreground'>
                    {t('sale.stockHint')} ({productAvailableMap[product.id] ?? 0})
                  </div>
                </div>
                <AppButton data-testid='pos-add-product-button' size='sm' onClick={() => addProduct(product)}>
                  {t('sale.add')}
                </AppButton>
              </div>
            ))}
          </div>
        </AppCard>

        <AppCard className='space-y-4 p-5'>
          <h2 className='text-lg font-semibold text-foreground'>{t('sale.cart')}</h2>
          <div data-testid='pos-cart' className='space-y-2'>
            {cartItems.map((item) => (
              <div key={item.productId} data-testid='pos-cart-item' className='grid grid-cols-12 items-center gap-2 border-b border-border/60 pb-2.5'>
                <div className='col-span-5 text-sm text-foreground'>{item.name}</div>
                <input
                  data-testid='pos-cart-quantity-input'
                  className='col-span-2 rounded-lg border border-border bg-card text-foreground px-2 py-1.5 text-sm'
                  type='number'
                  min={1}
                  value={item.quantity}
                  onChange={(e) => updateQuantity(item.productId, Number(e.target.value || 1))}
                />
                <div className='col-span-3 text-sm text-foreground'>{formatCurrencyVnd(item.subtotal)}</div>
                <button data-testid='pos-cart-remove-button' className='col-span-2 text-sm font-medium text-red-600 hover:text-red-700' onClick={() => removeItem(item.productId)}>
                  {t('actions.delete', { ns: 'common' })}
                </button>
              </div>
            ))}
          </div>
          <div className='space-y-1.5 pt-1'>
            <div data-testid='pos-cart-subtotal' className='text-sm text-muted-foreground'>
              {t('sale.quantity')}: {totalQuantity}
            </div>
            <div data-testid='pos-cart-total' className='text-2xl font-bold text-primary'>
              {t('sale.total')}: {formatCurrencyVnd(total)}
            </div>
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
            <select data-testid='pos-payment-method-select' className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value='CASH'>{t('payment.cash')}</option>
              <option value='COD'>{t('payment.cod')}</option>
              <option value='MOCK'>{t('payment.mock')}</option>
            </select>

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
            <div data-testid='pos-sale-success-message' className='rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400'>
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
