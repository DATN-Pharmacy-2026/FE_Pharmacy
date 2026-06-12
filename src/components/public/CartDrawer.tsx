import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useCartState } from '@stores/cart.store';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd } from '@utils/formatters';
import { useTranslation } from 'react-i18next';
import { ShoppingCart } from 'lucide-react';

const CartDrawer: React.FC = () => {
  const { t } = useTranslation('public');
  const [open, setOpen] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({});
  const { itemCount, cart, setCartFromResponse } = useCartState();
  const toast = useToast();
  const items = useMemo(() => cart?.items ?? [], [cart?.items]);
  const total = useMemo(
    () => items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0),
    [items],
  );

  React.useEffect(() => {
    setQuantityDrafts(Object.fromEntries(items.map((item) => [item.id, String(item.quantity)])));
  }, [items]);

  const onUpdateQuantity = async (itemId: string, nextQuantity: number) => {
    const quantity = Math.max(1, Math.floor(nextQuantity || 1));
    try {
      setBusyItemId(itemId);
      const updatedCart = await cartApi.updateItem(itemId, quantity);
      setCartFromResponse(updatedCart);
    } catch {
      toast.push(t('publicLayout.cart.updateFail'), 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  const onRemoveItem = async (itemId: string) => {
    try {
      setBusyItemId(itemId);
      const updatedCart = await cartApi.removeItem(itemId);
      setCartFromResponse(updatedCart);
    } catch {
      toast.push('Không thể xóa sản phẩm khỏi giỏ hàng.', 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="relative">
      <button data-testid="public-cart-drawer-toggle" className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#0F172A] hover:bg-slate-100" onClick={() => setOpen((v) => !v)}>
        <ShoppingCart size={22} strokeWidth={2} aria-hidden="true" className="text-[#0B5FFF]" />
        <span className="hidden md:inline">{t('publicLayout.cart.label', { count: itemCount })}</span>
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
                  <input
                    data-testid="public-cart-drawer-qty-input"
                    className="w-12 border-x border-slate-200 bg-white px-1 py-1 text-center text-xs outline-none"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={quantityDrafts[item.id] ?? String(item.quantity)}
                    disabled={busyItemId === item.id}
                    onFocus={(event) => event.currentTarget.select()}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === '' || /^\d+$/.test(value)) {
                        setQuantityDrafts((current) => ({ ...current, [item.id]: value }));
                      }
                    }}
                    onBlur={(event) => {
                      const quantity = Number(event.currentTarget.value);
                      if (quantity !== item.quantity) {
                        void onUpdateQuantity(item.id, quantity);
                      } else {
                        setQuantityDrafts((current) => ({ ...current, [item.id]: String(item.quantity) }));
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') event.currentTarget.blur();
                    }}
                  />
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
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    data-testid="public-cart-drawer-remove"
                    className="public-remove-btn"
                    onClick={() => void onRemoveItem(item.id)}
                    disabled={busyItemId === item.id}
                  >
                    Xóa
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
