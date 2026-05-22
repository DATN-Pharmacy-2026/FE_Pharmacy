import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useCartState } from '@stores/cart.store';
import { cartApi } from '@services/commerce/commerce.api';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd } from '@utils/formatters';

const CartDrawer: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const { itemCount, cart, refreshCart } = useCartState();
  const toast = useToast();
  const items = cart?.items || [];
  const total = useMemo(
    () => items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0),
    [items],
  );

  const onUpdateQuantity = async (itemId: string, nextQuantity: number) => {
    try {
      setBusyItemId(itemId);
      await cartApi.updateItem(itemId, Math.max(1, nextQuantity));
      await refreshCart();
    } catch {
      toast.push('Khong the cap nhat so luong.', 'error');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="relative">
      <button data-testid="public-cart-drawer-toggle" className="public-head-chip text-sm font-semibold" onClick={() => setOpen((v) => !v)}>
        Gio hang ({itemCount})
      </button>
      {open && (
        <div data-testid="public-cart-drawer" className="public-cart-drawer absolute right-0 z-30 mt-2 p-3">
          <p className="text-sm font-semibold">Gio hang</p>
          <div className="mt-2 max-h-72 space-y-2 overflow-auto">
            {items.length === 0 && <p className="text-xs text-slate-500">Chua co san pham trong gio.</p>}
            {items.slice(0, 5).map((item) => (
              <div key={item.id} className="rounded border border-slate-200 p-2">
                <p className="text-sm font-medium">{item.productName || item.product?.name || 'San pham'}</p>
                <p className="text-xs text-slate-500">SL {item.quantity} x {formatCurrencyVnd(item.unitPrice)}</p>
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
            <span>Tong</span>
            <span className="font-semibold">{formatCurrencyVnd(total)}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <Link to={ROUTE_PATHS.CART} className="flex-1 rounded border px-2 py-1 text-center text-sm" onClick={() => setOpen(false)}>
              Xem gio
            </Link>
            <Link to={ROUTE_PATHS.CHECKOUT} className="public-cart-checkout-btn flex-1 px-2 py-1 text-sm" onClick={() => setOpen(false)}>
              Thanh toan
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartDrawer;
