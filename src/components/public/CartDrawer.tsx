import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useCartState } from '@stores/cart.store';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd } from '@utils/formatters';
import { useTranslation } from 'react-i18next';
import { ShoppingCart, Package, Trash2 } from 'lucide-react';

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
        <div data-testid="public-cart-drawer" className="public-cart-drawer absolute right-0 z-30 mt-2 p-3 w-[360px] bg-white border border-slate-200 shadow-xl rounded-xl">
          <p className="text-sm font-semibold pb-2 border-b border-slate-100 !text-slate-900">{t('publicLayout.cart.title')}</p>
          <div className="mt-2 max-h-96 space-y-3 overflow-auto pr-1 text-slate-900">
            {items.length === 0 && <p className="text-xs text-slate-500 py-4 text-center">{t('publicLayout.cart.empty')}</p>}
            {items.slice(0, 5).map((item) => (
              <div key={item.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                {/* Image */}
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-slate-50">
                  {(item.product as any)?.imageUrl || (item as any)?.imageUrl ? (
                    <img src={(item.product as any)?.imageUrl || (item as any)?.imageUrl} alt={item.productName || item.product?.name} className="h-full w-full object-contain mix-blend-multiply" />
                  ) : (
                    <Package size={28} className="text-slate-300" />
                  )}
                </div>

                {/* Info */}
                <div className="flex flex-1 flex-col">
                  {/* Brand / Name */}
                  <div className="mb-1">
                    <p className="line-clamp-2 text-sm font-medium leading-tight !text-slate-900">
                      {item.productName || item.product?.name || t('publicLayout.nav.products')}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="mb-2">
                    <p className="text-sm font-bold !text-slate-900">{formatCurrencyVnd(item.unitPrice)}</p>
                  </div>

                  {/* Controls: Stepper & Trash */}
                  <div className="mt-auto flex items-center gap-3">
                    <div className="inline-flex h-7 items-center overflow-hidden rounded-full border border-slate-300 bg-white">
                      <button
                        type="button"
                        data-testid="public-cart-drawer-qty-minus"
                        className="flex h-7 w-7 min-w-[28px] max-w-[28px] items-center justify-center text-lg leading-none text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#0B5FFF] disabled:opacity-50"
                        onClick={() => void onUpdateQuantity(item.id, item.quantity - 1)}
                        disabled={busyItemId === item.id || item.quantity <= 1}
                      >
                        -
                      </button>
                      <input
                        data-testid="public-cart-drawer-qty-input"
                        className="w-8 bg-transparent p-0 text-center text-sm font-semibold text-[#0F172A] outline-none"
                        type="text"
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
                          if (quantity !== item.quantity && quantity > 0) {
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
                        className="flex h-7 w-7 min-w-[28px] max-w-[28px] items-center justify-center text-lg leading-none text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#0B5FFF]"
                        onClick={() => void onUpdateQuantity(item.id, item.quantity + 1)}
                        disabled={busyItemId === item.id}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="public-cart-drawer-remove"
                      className="ml-auto flex items-center justify-center p-1 text-slate-400 transition-colors hover:text-red-500"
                      onClick={() => void onRemoveItem(item.id)}
                      disabled={busyItemId === item.id}
                      title="Xóa sản phẩm"
                    >
                      <Trash2 size={18} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 flex items-center justify-between text-sm border-t border-slate-100">
            <span className="text-slate-500">{t('publicLayout.cart.total')}</span>
            <span className="text-lg font-bold text-[#0F172A]">{formatCurrencyVnd(total)}</span>
          </div>
          <div className="mt-4 flex gap-2">
            <Link to={ROUTE_PATHS.CART} className="flex-1 flex justify-center items-center h-10 rounded-lg border border-[#0B5FFF] text-[#0B5FFF] font-semibold hover:bg-slate-50" onClick={() => setOpen(false)}>
              {t('publicLayout.cart.viewCart')}
            </Link>
            <Link to={ROUTE_PATHS.CHECKOUT} className="flex-1 flex justify-center items-center h-10 rounded-lg bg-[#0B5FFF] !text-white font-semibold hover:bg-[#0847C4]" onClick={() => setOpen(false)}>
              {t('publicLayout.cart.checkout')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartDrawer;
