import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppButton, AppCard, ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';

const CartPage: React.FC = () => {
  const { push } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const loadCart = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await cartApi.getCurrent();
      setCart(data);
      setUnsupported(false);
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setUnsupported(true);
        setCart(null);
      } else {
        setError(getErrorMessage(e));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadCart(); }, []);

  const updateQty = async (itemId: string, value: number) => {
    try {
      const quantity = Math.max(1, value);
      const data = await cartApi.updateItem(itemId, quantity);
      setCart(data);
      push('Da cap nhat so luong.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const data = await cartApi.removeItem(itemId);
      setCart(data);
      push('Da xoa san pham khoi gio.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const clearCart = async () => {
    try {
      await cartApi.clear();
      await loadCart();
      push('Da xoa gio hang.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const total = useMemo(() => {
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0);
  }, [cart]);

  if (isLoading) return <LoadingState message='Dang tai du lieu...' />;

  if (unsupported) {
    return (
      <div data-testid='public-cart-page' className='space-y-4'>
        <h1 className='text-2xl font-bold'>Gio hang</h1>
        <EmptyState title='Gio hang chua ho tro trong demo' description='Backend cart endpoint chua san sang.' />
      </div>
    );
  }

  if (error) return <ErrorState title='Loi gio hang' message={error} retry={loadCart} />;

  const items = cart?.items ?? [];

  return (
    <div data-testid='public-cart-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Gio hang</h1>
        <AppButton data-testid='cart-clear-button' variant='outline' onClick={() => setConfirmClear(true)} disabled={items.length === 0}>Xoa tat ca</AppButton>
      </div>

      {items.length === 0 ? (
        <EmptyState title='Gio hang dang trong.' description='Hay them san pham tu trang san pham.' action={<Link to={ROUTE_PATHS.PRODUCTS}><AppButton>Tiep tuc mua</AppButton></Link>} />
      ) : (
        <AppCard>
          <div data-testid='cart-items' className='space-y-3 overflow-x-auto'>
            {items.map((item) => {
              const line = item.lineTotal ?? item.unitPrice * item.quantity;
              return (
                <div key={item.id} data-testid='cart-item' className='grid grid-cols-12 gap-2 items-center border-b pb-3 min-w-[760px]'>
                  <div className='col-span-5'>
                    <div className='font-medium'>{item.productName || item.product?.name || 'San pham'}</div>
                    <div className='text-xs text-muted-foreground'>{item.sku || item.product?.sku || ''}</div>
                  </div>
                  <div className='col-span-2 text-sm'>{formatCurrencyVnd(item.unitPrice)}</div>
                  <div className='col-span-2'>
                    <input data-testid='cart-quantity-input' className='w-20 border rounded px-2 py-1' type='number' min={1} value={item.quantity} onChange={(e) => updateQty(item.id, Number(e.target.value || 1))} />
                  </div>
                  <div className='col-span-2 font-medium'>{formatCurrencyVnd(line)}</div>
                  <div className='col-span-1 text-right'>
                    <button data-testid='cart-remove-button' className='text-red-600 text-sm' onClick={() => removeItem(item.id)}>Xoa</button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className='mt-4 flex items-center justify-between'>
            <div data-testid='cart-total' className='font-bold text-lg'>Tong: {formatCurrencyVnd(total)}</div>
            <Link to={ROUTE_PATHS.CHECKOUT}><AppButton data-testid='checkout-button' disabled={items.length === 0}>Thanh toan</AppButton></Link>
          </div>
        </AppCard>
      )}

      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => { await clearCart(); setConfirmClear(false); }}
        title='Xac nhan xoa gio hang?'
        description='Thao tac nay khong the hoan tac.'
        cancelText='Huy'
        confirmText='Xac nhan'
        variant='danger'
      />
    </div>
  );
};

export default CartPage;
