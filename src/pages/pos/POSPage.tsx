import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppButton, AppCard, ConfirmDialog, EmptyState } from '@components/common';
import { catalogService } from '@services/catalog/catalog.service';
import { posApi } from '@services/operation/operation.api';
import type { Product } from '@services/catalog/catalog.types';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useBranchContext } from '@hooks/useBranchContext';
import { Link } from 'react-router-dom';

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

const POSPage: React.FC = () => {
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
      setResults(data.items);
    } catch (error) {
      push(getErrorMessage(error), 'error');
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const addProduct = (product: Product) => {
    setCartItems((prev) => {
      const found = prev.find((item) => item.productId === product.id);
      if (found) {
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
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: validQty, subtotal: validQty * item.unitPrice }
          : item,
      ),
    );
  };

  const removeItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => setCartItems([]);

  const submitSale = async () => {
    setSaleError('');
    setSaleSuccess(null);

    if (!selectedBranchId || !selectedWarehouseId) {
      setSaleError('Chưa chọn chi nhánh/kho.');
      return;
    }
    if (cartItems.length === 0) {
      setSaleError('Giỏ hàng đang trống.');
      return;
    }
    if (paymentMethod === 'CASH' && Number(cashReceived || 0) < total) {
      setSaleError('Khách đưa chưa đủ tiền.');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        paymentMethod,
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
      };
      const result = await posApi.submit(payload);
      setSaleSuccess({ receiptId: result.receiptId, orderId: result.id });
      setCartItems([]);
      setCashReceived('');
      push('Hoàn tất bán hàng thành công.', 'success');
    } catch (error) {
      const message = getErrorMessage(error);
      setSaleError(message);
      push(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!selectedBranchId || !selectedWarehouseId) {
    return (
      <div data-testid='pos-sale-page' className='space-y-4'>
        <EmptyState title='Chưa chọn chi nhánh/kho' description='Vui lòng chọn chi nhánh và kho trước khi bán hàng.' />
      </div>
    );
  }

  return (
    <div data-testid='pos-sale-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Bán hàng POS</h1>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <AppCard className='space-y-4'>
          <h2 className='font-semibold'>Tìm thuốc theo tên, SKU hoặc mã vạch</h2>
          <div className='space-y-3'>
            <input
              ref={searchRef}
              data-testid='pos-product-search-input'
              className='h-10 w-full rounded border px-3'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void searchProducts()}
              placeholder='Tên thuốc...'
            />
            <input
              data-testid='pos-barcode-input'
              className='h-10 w-full rounded border px-3'
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void searchProducts()}
              placeholder='SKU / mã vạch'
            />
            <AppButton data-testid='pos-product-search-button' onClick={() => void searchProducts()} loading={isSearching}>
              Tìm
            </AppButton>
          </div>

          <div data-testid='pos-product-result-list' className='space-y-2'>
            {results.map((product) => (
              <div key={product.id} data-testid='pos-product-result-item' className='flex items-center justify-between rounded border p-2'>
                <div>
                  <div className='font-medium'>{product.name}</div>
                  <div className='text-xs text-muted-foreground'>{product.sku || '-'}</div>
                  <div data-testid='pos-stock-status' className='text-xs text-muted-foreground'>Tồn kho sẽ được kiểm tra khi tạo đơn.</div>
                </div>
                <AppButton data-testid='pos-add-product-button' size='sm' onClick={() => addProduct(product)}>
                  Thêm
                </AppButton>
              </div>
            ))}
          </div>
        </AppCard>

        <AppCard className='space-y-4'>
          <h2 className='font-semibold'>Giỏ hàng</h2>
          <div data-testid='pos-cart' className='space-y-2'>
            {cartItems.map((item) => (
              <div key={item.productId} data-testid='pos-cart-item' className='grid grid-cols-12 items-center gap-2 border-b pb-2'>
                <div className='col-span-5 text-sm'>{item.name}</div>
                <input
                  data-testid='pos-cart-quantity-input'
                  className='col-span-2 h-9 rounded border px-2'
                  type='number'
                  min={1}
                  value={item.quantity}
                  onChange={(e) => updateQuantity(item.productId, Number(e.target.value || 1))}
                />
                <div className='col-span-3 text-sm'>{formatCurrencyVnd(item.subtotal)}</div>
                <button data-testid='pos-cart-remove-button' className='col-span-2 text-sm text-red-600' onClick={() => removeItem(item.productId)}>
                  Xóa
                </button>
              </div>
            ))}
          </div>
          <div data-testid='pos-cart-subtotal' className='text-sm'>Số lượng: {totalQuantity}</div>
          <div data-testid='pos-cart-total' className='font-bold'>Tổng cộng: {formatCurrencyVnd(total)}</div>

          <div className='space-y-3'>
            <div className='space-y-1'>
              <label className='text-sm font-medium'>Tên khách hàng</label>
              <input
                data-testid='pos-customer-name-input'
                className='h-10 w-full rounded border px-3'
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder='Khách hàng (tùy chọn)'
              />
            </div>
            <div className='space-y-1'>
              <label className='text-sm font-medium'>Số điện thoại</label>
              <input
                data-testid='pos-customer-phone-input'
                className='h-10 w-full rounded border px-3'
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder='Số điện thoại (tùy chọn)'
              />
            </div>
            <div className='space-y-1'>
              <label className='text-sm font-medium'>Phương thức thanh toán</label>
              <select
                data-testid='pos-payment-method-select'
                className='h-10 w-full rounded border px-3'
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value='CASH'>Tiền mặt</option>
                <option value='COD'>COD</option>
                <option value='MOCK'>MOCK</option>
              </select>
            </div>

            {paymentMethod === 'CASH' && (
              <div className='space-y-2'>
                <div className='space-y-1'>
                  <label className='text-sm font-medium'>Khách đưa</label>
                  <input
                    data-testid='pos-cash-received-input'
                    className='h-10 w-full rounded border px-3'
                    type='number'
                    min={0}
                    value={cashReceived}
                    onChange={(e) => setCashReceived(e.target.value)}
                    placeholder='Số tiền khách đưa'
                  />
                </div>
                <div data-testid='pos-change-amount' className='text-sm'>Tiền thừa: {formatCurrencyVnd(changeAmount)}</div>
              </div>
            )}
          </div>

          <div data-testid='pos-payment-status' className='text-xs text-muted-foreground'>
            Trạng thái thanh toán sẽ do backend xác nhận.
          </div>

          <div className='flex gap-2 pt-1'>
            <AppButton data-testid='pos-cart-clear-button' variant='outline' onClick={() => setConfirmClear(true)}>
              Xóa giỏ
            </AppButton>
            <AppButton
              data-testid='pos-submit-sale-button'
              onClick={() => void submitSale()}
              disabled={cartItems.length === 0}
              loading={isSubmitting}
            >
              Hoàn tất bán hàng
            </AppButton>
          </div>
          {saleError && <div data-testid='pos-sale-error-message' className='text-sm text-red-600'>{saleError}</div>}
          {saleSuccess && (
            <div data-testid='pos-sale-success-message' className='rounded border border-green-200 bg-green-50 p-3 text-sm text-green-700'>
              Tạo đơn POS thành công.
              <div data-testid='pos-created-order-code'>Mã đơn: {saleSuccess.orderId || '-'}</div>
              {saleSuccess.receiptId && (
                <Link data-testid='pos-view-receipt-button' className='underline' to={`/pos/receipts/${saleSuccess.receiptId}`}>
                  Xem hóa đơn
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
        title='Xác nhận xóa giỏ hàng?'
        description='Thao tác này sẽ xóa toàn bộ mặt hàng trong giỏ.'
        cancelText='Hủy'
        confirmText='Xác nhận'
      />
    </div>
  );
};

export default POSPage;
