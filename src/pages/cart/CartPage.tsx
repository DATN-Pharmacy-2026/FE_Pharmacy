import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppButton, ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useCartState } from '@stores/cart.store';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService, toAvailabilityLabel } from '@services/public/availability.service';
import { prescriptionService } from '@services/public/prescription.service';
import { useSeo } from '@hooks/useSeo';

const CartPage: React.FC = () => {
  useSeo('Gio hang | PharmPlus', 'Quan ly gio hang va kiem tra dieu kien dat hang.');
  const { push } = useToast();
  const { refreshCart } = useCartState();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [prescriptionDraft, setPrescriptionDraft] = useState(prescriptionService.getDraft());
  const [voucherCode, setVoucherCode] = useState('');
  const { selectedBranchId } = usePublicSession();

  const loadCart = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await cartApi.getCurrent();
      setCart(data);
      setUnsupported(false);
      await refreshCart();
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
      await refreshCart();
      push('Da cap nhat so luong.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const data = await cartApi.removeItem(itemId);
      setCart(data);
      await refreshCart();
      push('Da xoa san pham khoi gio.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const clearCart = async () => {
    try {
      await cartApi.clear();
      await loadCart();
      await refreshCart();
      push('Da xoa gio hang.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const total = useMemo(() => {
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0);
  }, [cart]);

  const validations = useMemo(
    () => availabilityService.validateCartItems(cart?.items ?? [], selectedBranchId || undefined),
    [cart, selectedBranchId],
  );
  const items = cart?.items ?? [];
  const hasOutOfStock = validations.some((item) => !item.valid);
  const requiresPrescription = items.some((item) => Boolean(item.product?.requiresPrescription));
  const missingPrescription = requiresPrescription && prescriptionDraft.length === 0;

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

  return (
    <div data-testid='public-cart-page' className='public-cart-page'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Gio hang</h1>
        <AppButton data-testid='cart-clear-button' variant='outline' onClick={() => setConfirmClear(true)} disabled={items.length === 0}>Xoa tat ca</AppButton>
      </div>

      {items.length === 0 ? (
        <EmptyState title='Gio hang dang trong.' description='Hay them san pham tu trang san pham.' action={<Link to={ROUTE_PATHS.PRODUCTS}><AppButton>Tiep tuc mua</AppButton></Link>} />
      ) : (
        <div className='public-cart-layout'>
          <section className='public-cart-items'>
            <div className='border-b border-slate-200 px-3 py-3 text-xs text-slate-600'>
              Kiem tra lai thong tin thuoc, lieu dung va chi nhanh nhan hang truoc khi thanh toan.
            </div>
            <div data-testid='cart-items'>
              {items.map((item) => {
                const line = item.lineTotal ?? item.unitPrice * item.quantity;
                return (
                  <div key={item.id} data-testid='cart-item' className='public-cart-item'>
                    <div className='public-cart-item-thumb' />
                    <div>
                      <div className='public-cart-item-title'>{item.productName || item.product?.name || 'San pham'}</div>
                      <div className='public-cart-item-meta'>{item.sku || item.product?.sku || ''}</div>
                      <div className='mt-1 flex flex-wrap gap-2'>
                        <span className='stock-status stock-status--low-stock'>
                          {toAvailabilityLabel(validations.find((x) => x.itemId === item.id)?.status || 'IN_STOCK')}
                        </span>
                        {item.product?.requiresPrescription && (
                          <span className='stock-status stock-status--prescription-required'>Can toa thuoc</span>
                        )}
                      </div>
                      <div className='public-cart-item-controls'>
                        <span className='text-sm font-semibold text-slate-800'>{formatCurrencyVnd(line)}</span>
                        <input data-testid='cart-quantity-input' className='public-qty-control rounded border px-2 py-1' type='number' min={1} value={item.quantity} onChange={(e) => updateQty(item.id, Number(e.target.value || 1))} />
                        <button data-testid='cart-remove-button' className='public-remove-btn' onClick={() => removeItem(item.id)}>Xoa</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <aside className='public-cart-summary'>
            <div data-testid='cart-total' className='font-bold text-lg'>Tong: {formatCurrencyVnd(total)}</div>
            <div className='public-cart-voucher'>
              <input
                data-testid='cart-voucher-input'
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder='Nhap ma voucher'
              />
              <AppButton
                data-testid='cart-apply-voucher-button'
                variant='outline'
                onClick={() => push('Voucher se duoc ap dung o buoc checkout.', 'info')}
              >
                Ap dung
              </AppButton>
            </div>
            <div className='mt-3'>
              <Link to={ROUTE_PATHS.CHECKOUT}>
                <button className='public-cart-checkout-btn' data-testid='checkout-button' disabled={items.length === 0 || hasOutOfStock || missingPrescription}>
                  Thanh toan
                </button>
              </Link>
            </div>

            {requiresPrescription && (
              <div data-testid='cart-prescription-warning' className='alert alert--warning mt-3 space-y-2'>
                <p>Gio hang co thuoc ke don. Vui long tai toa thuoc truoc khi dat hang.</p>
                <input
                  data-testid='cart-prescription-upload-input'
                  type='file'
                  accept='image/*'
                  multiple
                  onChange={(e) => {
                    if (e.target.files?.length) setPrescriptionDraft(prescriptionService.addDraftFiles(e.target.files));
                  }}
                />
                {prescriptionDraft.length > 0 && (
                  <div className='space-y-1 text-xs'>
                    {prescriptionDraft.map((item) => (
                      <div key={item.id} className='flex items-center justify-between'>
                        <span>{item.name}</span>
                        <button
                          type='button'
                          className='btn btn--ghost text-red-600'
                          onClick={() => setPrescriptionDraft(prescriptionService.removeDraftFile(item.id))}
                        >
                          Xoa
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {hasOutOfStock && (
              <div data-testid='cart-inventory-warning' className='alert alert--warning mt-2'>
                Co san pham het hang tai chi nhanh da chon. Vui long doi chi nhanh hoac cap nhat gio hang.
              </div>
            )}
          </aside>
        </div>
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
