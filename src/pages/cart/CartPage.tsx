import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppButton, ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useToast } from '@stores/toast.store';
import { formatCurrencyVnd, getErrorMessage } from '@utils/formatters';
import { useCartState } from '@stores/cart.store';
import { getStockStatusDisplay, verifyCartStock, type StockIssue } from '@services/public/inventory-ux.service';
import { prescriptionService } from '@services/public/prescription.service';
import { usePublicSession } from '@stores/public-session.store';
import { useSeo } from '@hooks/useSeo';
import { ShoppingCart, ChevronLeft, Trash2, Info, Ticket, Lock, Package, Home } from 'lucide-react';

const CartPage: React.FC = () => {
  useSeo('Giỏ hàng | PharmPlus', 'Quản lý giỏ hàng và kiểm tra điều kiện đặt hàng.');
  const { push } = useToast();
  const { refreshCart, setCartFromResponse } = useCartState();
  const { selectedBranchId } = usePublicSession();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [prescriptionDraft, setPrescriptionDraft] = useState(prescriptionService.getDraft());
  const [voucherCode, setVoucherCode] = useState('');
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({});
  const [stockIssues, setStockIssues] = useState<StockIssue[]>([]);
  const [isCheckingStock, setIsCheckingStock] = useState(false);

  const loadCart = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await cartApi.getCurrent();
      setCart(data);
      setQuantityDrafts(Object.fromEntries(data.items.map((item) => [item.id, String(item.quantity)])));
      setCartFromResponse(data);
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
  }, [setCartFromResponse]);

  useEffect(() => { void loadCart(); }, [loadCart]);

  useEffect(() => {
    const items = cart?.items ?? [];
    if (!selectedBranchId || items.length === 0) {
      setStockIssues([]);
      setIsCheckingStock(false);
      return;
    }

    let active = true;
    const run = async () => {
      try {
        setIsCheckingStock(true);
        const issues = await verifyCartStock(selectedBranchId, items);
        if (active) {
          setStockIssues(issues);
        }
      } catch {
        if (active) {
          setStockIssues([]);
        }
      } finally {
        if (active) {
          setIsCheckingStock(false);
        }
      }
    };

    void run();
    return () => {
      active = false;
    };
  }, [cart, selectedBranchId]);

  const updateQty = async (itemId: string, value: number) => {
    try {
      const quantity = Math.max(1, Math.floor(value || 1));
      const data = await cartApi.updateItem(itemId, quantity);
      setCart(data);
      setQuantityDrafts(Object.fromEntries(data.items.map((item) => [item.id, String(item.quantity)])));
      setCartFromResponse(data);
      push('Đã cập nhật số lượng.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const data = await cartApi.removeItem(itemId);
      setCart(data);
      setCartFromResponse(data);
      push('Đã xóa sản phẩm khỏi giỏ.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const clearCart = async () => {
    try {
      await cartApi.clear();
      await loadCart();
      await refreshCart();
      push('Đã xóa giỏ hàng.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const total = useMemo(() => {
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0);
  }, [cart]);

  const items = cart?.items ?? [];
  const requiresPrescription = items.some((item) => Boolean(item.product?.requiresPrescription));
  const missingPrescription = requiresPrescription && prescriptionDraft.length === 0;
  const stockIssueMap = useMemo(
    () => new Map(stockIssues.map((issue) => [issue.itemId || issue.productId, issue])),
    [stockIssues],
  );
  const hasStockIssues = stockIssues.length > 0;

  const syncInvalidItemsToMax = async () => {
    if (!cart || stockIssues.length === 0) return;

    try {
      for (const issue of stockIssues) {
        if (!issue.itemId) continue;
        if (issue.availableQty <= 0) {
          const updatedCart = await cartApi.removeItem(issue.itemId);
          setCart(updatedCart);
          setQuantityDrafts(Object.fromEntries(updatedCart.items.map((item) => [item.id, String(item.quantity)])));
          setCartFromResponse(updatedCart);
          continue;
        }

        const updatedCart = await cartApi.updateItem(issue.itemId, issue.availableQty);
        setCart(updatedCart);
        setQuantityDrafts(Object.fromEntries(updatedCart.items.map((item) => [item.id, String(item.quantity)])));
        setCartFromResponse(updatedCart);
      }

      push('Đã cập nhật giỏ hàng về số lượng tối đa theo tồn kho.', 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  if (isLoading) return <LoadingState message='Đang tải dữ liệu...' />;

  if (unsupported) {
    return (
      <div data-testid='public-cart-page' className='mx-auto max-w-[1200px] px-4 py-8 space-y-4'>
        <h1 className='text-2xl font-bold'>Giỏ hàng</h1>
        <EmptyState title='Giỏ hàng chưa hỗ trợ trong demo' description='Backend cart endpoint chưa sẵn sàng.' />
      </div>
    );
  }

  if (error) return <ErrorState title='Lỗi giỏ hàng' message={error} retry={loadCart} />;

  return (
    <div className='bg-[#F8FAFC] min-h-[calc(100vh-64px)] w-full'>
      <div data-testid='public-cart-page' className='mx-auto max-w-[1200px] px-4 py-6'>
        
        {items.length === 0 ? (
          <EmptyState title='Giỏ hàng đang trống.' description='Hãy thêm sản phẩm từ trang sản phẩm.' action={<Link to={ROUTE_PATHS.PRODUCTS}><AppButton>Tiếp tục mua</AppButton></Link>} />
        ) : (
          <div className='flex flex-col lg:flex-row gap-6'>
            
            {/* Left Column: Cart Items */}
            <div className='flex-1 flex flex-col gap-4'>
              <div className='rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm'>
                <div className='divide-y divide-slate-100'>
                  {items.map((item) => {
                    const line = item.lineTotal ?? item.unitPrice * item.quantity;
                    const imageUrl = (item.product as any)?.imageUrl || (item as any)?.imageUrl;
                    const stockIssue = stockIssueMap.get(item.id) || stockIssueMap.get(item.productId);
                    const maxAvailableQty = stockIssue ? stockIssue.availableQty : Number.POSITIVE_INFINITY;
                    const stockDisplay = Number.isFinite(maxAvailableQty)
                      ? getStockStatusDisplay(maxAvailableQty)
                      : null;
                    
                    return (
                      <div
                        key={item.id}
                        data-testid='cart-item'
                        className={`p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 transition-colors ${
                          stockIssue ? 'bg-red-50/70 ring-1 ring-red-200' : 'hover:bg-slate-50'
                        }`}
                      >
                        {/* Image */}
                        <div className='flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-[#F8FBFF] p-2'>
                          {imageUrl ? (
                            <img src={imageUrl} alt={item.productName || item.product?.name} className='h-full w-full object-contain mix-blend-multiply' />
                          ) : (
                            <Package size={32} className="text-slate-300" />
                          )}
                        </div>

                        {/* Info */}
                        <div className='flex-1 min-w-0 pr-4'>
                          <h3 className='font-bold text-slate-900 leading-tight mb-1 line-clamp-2'>{item.productName || item.product?.name || 'Sản phẩm'}</h3>
                          <p className='text-xs text-slate-500 mb-2'>{item.sku || item.product?.sku || 'SKU-UNKNOWN'}</p>
                          {stockDisplay && (
                            <p className={`mb-2 text-xs font-semibold ${
                              stockDisplay.tone === 'danger'
                                ? 'text-red-600'
                                : stockDisplay.tone === 'warning'
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                            }`}>
                              {stockDisplay.text}
                            </p>
                          )}
                          <p className='font-bold text-slate-900'>{formatCurrencyVnd(item.unitPrice)}</p>
                          {stockIssue && (
                            <div className='mt-3 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm text-red-600'>
                              <p className='font-semibold'>{stockIssue.message}</p>
                              <button
                                type='button'
                                className='mt-2 text-sm font-semibold text-[#0B5FFF] transition-colors hover:text-[#0847C4]'
                                onClick={() => {
                                  if (stockIssue.availableQty <= 0) {
                                    void removeItem(item.id);
                                    return;
                                  }
                                  void updateQty(item.id, stockIssue.availableQty);
                                }}
                              >
                                Cập nhật về số lượng tối đa
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Controls Area */}
                        <div className='flex w-full sm:w-auto items-center justify-between sm:justify-end gap-4 sm:gap-6 shrink-0'>
                          {/* Stepper */}
                          <div className='flex h-10 items-center rounded-lg border border-slate-200 bg-white shadow-sm shrink-0' style={{ width: '120px' }}>
                            <button className='flex h-full w-10 shrink-0 items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-[#0B5FFF] transition-colors rounded-l-lg' onClick={() => void updateQty(item.id, item.quantity - 1)}>-</button>
                            <input
                              data-testid='cart-quantity-input'
                              className='h-full flex-1 border-x border-slate-200 text-center text-sm font-semibold text-slate-900 outline-none min-w-0 bg-transparent'
                              type='text'
                              inputMode='numeric'
                              value={quantityDrafts[item.id] ?? String(item.quantity)}
                              onFocus={(event) => event.currentTarget.select()}
                              onChange={(event) => {
                                const value = event.target.value;
                                if (value === '' || /^\d+$/.test(value)) {
                                  setQuantityDrafts((current) => ({ ...current, [item.id]: value }));
                                }
                              }}
                              onBlur={(event) => {
                                const quantity = Number(event.currentTarget.value);
                                if (quantity > 0 && quantity !== item.quantity) {
                                  void updateQty(item.id, quantity);
                                } else {
                                  setQuantityDrafts((current) => ({ ...current, [item.id]: String(item.quantity) }));
                                }
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') event.currentTarget.blur();
                              }}
                            />
                            <button
                              className='flex h-full w-10 shrink-0 items-center justify-center text-slate-500 hover:bg-slate-50 hover:text-[#0B5FFF] transition-colors rounded-r-lg disabled:cursor-not-allowed disabled:text-slate-300'
                              onClick={() => void updateQty(item.id, item.quantity + 1)}
                              disabled={item.quantity >= maxAvailableQty}
                            >
                              +
                            </button>
                          </div>

                          {/* Total Price & Delete */}
                          <div className='flex items-center gap-6 shrink-0'>
                            <div className='w-28 text-right'>
                              <p className='font-bold text-[#0B5FFF] text-base'>{formatCurrencyVnd(line)}</p>
                            </div>
                            <button className='text-slate-400 hover:text-red-500 transition-colors p-2 -mr-2 rounded-full hover:bg-red-50' onClick={() => removeItem(item.id)}>
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Actions */}
                <div className='flex items-center justify-between border-t border-slate-200 p-5 bg-white'>
                  <Link to={ROUTE_PATHS.PRODUCTS} className='flex items-center gap-2 rounded-lg border border-[#0B5FFF] px-5 py-2 text-sm font-semibold text-[#0B5FFF] transition-colors hover:bg-blue-50'>
                    <ChevronLeft size={18} /> Tiếp tục mua sắm
                  </Link>
                  <button className='flex items-center gap-2 text-sm font-medium text-red-500 transition-colors hover:text-red-600' onClick={() => setConfirmClear(true)}>
                    Xóa tất cả <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              {requiresPrescription && (
                <div data-testid='cart-prescription-warning' className='rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm'>
                  <div className='mb-3 flex items-start gap-3'>
                    <Info size={24} className='shrink-0 text-amber-600'/>
                    <div>
                      <h3 className='font-bold text-amber-800'>Giỏ hàng có thuốc kê đơn</h3>
                      <p className='text-sm text-amber-700 mt-1'>Vui lòng tải toa thuốc hợp lệ trước khi đặt hàng để dược sĩ kiểm duyệt.</p>
                    </div>
                  </div>
                  <div className='ml-9'>
                    <input
                      data-testid='cart-prescription-upload-input'
                      type='file'
                      accept='image/*'
                      multiple
                      className='block w-full text-sm text-slate-500 file:mr-4 file:rounded-lg file:border-0 file:bg-amber-100 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-amber-700 hover:file:bg-amber-200'
                      onChange={(e) => {
                        if (e.target.files?.length) setPrescriptionDraft(prescriptionService.addDraftFiles(e.target.files));
                      }}
                    />
                    {prescriptionDraft.length > 0 && (
                      <div className='mt-3 space-y-2 text-sm'>
                        {prescriptionDraft.map((item) => (
                          <div key={item.id} className='flex items-center justify-between rounded-lg bg-white/60 p-2 border border-amber-100'>
                            <span className='font-medium text-amber-900 truncate pr-4'>{item.name}</span>
                            <button
                              type='button'
                              className='text-red-500 hover:text-red-600 font-medium shrink-0'
                              onClick={() => setPrescriptionDraft(prescriptionService.removeDraftFile(item.id))}
                            >
                              Xóa
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Order Summary */}
            <div className='w-full lg:w-[380px] shrink-0'>
              <div className='sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'>
                <h2 className='mb-5 text-lg font-bold text-slate-900'>Tóm tắt đơn hàng</h2>
                {hasStockIssues && (
                  <div className='mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600'>
                    <p className='font-semibold'>Có sản phẩm đang vượt quá tồn kho.</p>
                    <button
                      type='button'
                      className='mt-2 font-semibold text-[#0B5FFF] transition-colors hover:text-[#0847C4]'
                      onClick={() => void syncInvalidItemsToMax()}
                    >
                      Cập nhật về số lượng tối đa
                    </button>
                  </div>
                )}
                {isCheckingStock && (
                  <div className='mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700'>
                    Đang kiểm tra tồn kho trong giỏ hàng...
                  </div>
                )}
                
                <div className='mb-5 space-y-4 text-sm text-slate-600'>
                  <div className='flex justify-between'>
                    <span>Tạm tính ({items.length} sản phẩm)</span>
                    <span className='font-bold text-slate-900'>{formatCurrencyVnd(total)}</span>
                  </div>
                  <div className='flex justify-between'>
                    <span>Giảm giá</span>
                    <span className='font-bold text-slate-900'>0 đ</span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='flex items-center gap-1.5'>Phí vận chuyển <Info size={14} className='text-slate-400' /></span>
                    <span className='font-bold text-slate-900'>0 đ</span>
                  </div>
                </div>

                <div className='mb-5 border-t border-slate-100 pt-5'>
                  <div className='flex items-end justify-between'>
                    <div>
                      <div className='mb-1 font-bold text-slate-900'>Tổng thanh toán</div>
                      <div className='text-[11px] text-slate-500'>(Đã bao gồm VAT nếu có)</div>
                    </div>
                    <div className='text-2xl font-bold text-[#0B5FFF]'>{formatCurrencyVnd(total)}</div>
                  </div>
                </div>

                <div className='mb-5 flex gap-2'>
                  <div className='flex h-11 flex-1 items-center rounded-lg border border-slate-200 bg-white px-3 focus-within:border-[#0B5FFF] transition-colors'>
                    <Ticket size={20} className='mr-2 shrink-0 text-[#0B5FFF]' />
                    <input
                      className='h-full w-full bg-transparent text-sm outline-none placeholder:text-slate-400'
                      placeholder='Nhập mã voucher'
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value)}
                    />
                  </div>
                  <button
                    className='h-11 whitespace-nowrap rounded-lg border border-[#0B5FFF] px-5 text-sm font-semibold text-[#0B5FFF] transition-colors hover:bg-blue-50'
                    onClick={() => push('Voucher sẽ được áp dụng ở bước checkout.', 'info')}
                  >
                    Áp dụng
                  </button>
                </div>

                <Link
                  to={ROUTE_PATHS.CHECKOUT}
                  className={`flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0B5FFF] font-bold !text-white transition-colors hover:bg-[#0847C4] ${
                    items.length === 0 || missingPrescription || hasStockIssues || isCheckingStock ? 'pointer-events-none opacity-50' : 'shadow-md shadow-blue-500/20'
                  }`}
                  onClick={(e) => {
                    if (items.length === 0 || missingPrescription || hasStockIssues || isCheckingStock) e.preventDefault();
                  }}
                >
                  <Lock size={18} /> Thanh toán
                </Link>
              </div>
            </div>
            
          </div>
        )}

        <ConfirmDialog
          isOpen={confirmClear}
          onClose={() => setConfirmClear(false)}
          onConfirm={async () => { await clearCart(); setConfirmClear(false); }}
          title='Xác nhận xóa giỏ hàng?'
          description='Tất cả sản phẩm trong giỏ sẽ bị xóa và thao tác này không thể hoàn tác.'
          cancelText='Hủy'
          confirmText='Xóa tất cả'
          variant='danger'
        />
      </div>
    </div>
  );
};

export default CartPage;
