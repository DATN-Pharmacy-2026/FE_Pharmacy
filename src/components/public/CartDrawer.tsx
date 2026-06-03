import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useCartState } from '@stores/cart.store';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd } from '@utils/formatters';
import { useTranslation } from 'react-i18next';

const CartDrawer: React.FC = () => {
  const { t } = useTranslation('public');
  const [open, setOpen] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const { itemCount, cart, setCartFromResponse } = useCartState();
  const toast = useToast();
  const items = useMemo(() => cart?.items ?? [], [cart?.items]);
  const total = useMemo(
    () => items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0),
    [items],
  );

  const onUpdateQuantity = async (itemId: string, nextQuantity: number) => {
    try {
      setBusyItemId(itemId);
      const updatedCart = await cartApi.updateItem(itemId, Math.max(1, nextQuantity));
      setCartFromResponse(updatedCart);
    } catch {
      toast.push(t('publicLayout.cart.updateFail'), 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="relative">
      <button data-testid="public-cart-drawer-toggle" className="public-head-chip text-sm font-semibold" onClick={() => setOpen((v) => !v)}>
        {t('publicLayout.cart.label', { count: itemCount })}
      </button>
      {open && (
        <div data-testid="public-cart-drawer" className="public-cart-drawer absolute right-0 z-30 mt-2 p-3">
          <p className="text-sm font-semibold">{t('publicLayout.cart.title')}</p>
          <div className="mt-2 max-h-72 space-y-2 overflow-auto">
            {items.length === 0 && <p className="text-xs text-slate-500">{t('publicLayout.cart.empty')}</p>}
            {items.slice(0, 5).map((item) => (
              <div key={item.id} className="rounded border border-slate-200 p-2">
                <p className="text-sm font-medium">{item.productName || item.product?.name || t('publicLayout.nav.products')}</p>
                <p className="text-xs text-slate-500">{t('publicLayout.cart.qty')} {item.quantity} x {formatCurrencyVnd(item.unitPrice)}</p>
                <div className="mt-2 inline-flex items-center gap-1 rounded border border-slate-200">
                  <button
                    type="button"
                    data-testid="public-cart-drawer-qty-minus"
                    className="px-2 py-1 text-sm"
                    onClick={() => void onUpdateQuantity(item.id, item.quantity - 1)}
                    disabled={busyItemId === item.id || item.quantity <= 1}
                  >
                    -
                  </button>
                  <span className="min-w-8 text-center text-xs">{item.quantity}</span>
                  <button
                    type="button"
                    data-testid="public-cart-drawer-qty-plus"
                    className="px-2 py-1 text-sm"
                    onClick={() => void onUpdateQuantity(item.id, item.quantity + 1)}
                    disabled={busyItemId === item.id}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span>{t('publicLayout.cart.total')}</span>
            <span className="font-semibold">{formatCurrencyVnd(total)}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <Link to={ROUTE_PATHS.CART} className="public-cart-view-btn flex-1" onClick={() => setOpen(false)}>
              {t('publicLayout.cart.viewCart')}
            </Link>
            <Link to={ROUTE_PATHS.CHECKOUT} className="public-cart-checkout-btn flex-1" onClick={() => setOpen(false)}>
              {t('publicLayout.cart.checkout')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartDrawer;
