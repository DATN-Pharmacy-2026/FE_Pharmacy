import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppButton, AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi, checkoutApi, couponApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatCurrencyVnd } from '@utils/formatters';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService, PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { prescriptionService } from '@services/public/prescription.service';
import { userNotificationService } from '@services/public/user-notification.service';
import { useSeo } from '@hooks/useSeo';

const CheckoutPage: React.FC = () => {
  useSeo('Thanh toan don hang | PharmPlus', 'Hoan tat thong tin giao hang va dat don thuoc an toan.');
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [deliveryMethod, setDeliveryMethod] = useState<'STANDARD' | 'EXPRESS'>('STANDARD');
  const [pickupBranches, setPickupBranches] = useState<Branch[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ orderId?: string; paymentUrl?: string; status?: string } | null>(null);
  const [prescriptionDraft, setPrescriptionDraft] = useState(prescriptionService.getDraft());
  const { selectedRegion, selectedBranchId, pickupBranchId, setPickupBranchId } = usePublicSession();
  const navigate = useNavigate();
  const location = useLocation();

  const load = async () => {
    try {
      setIsLoading(true);
      const data = await cartApi.getCurrent();
      setCart(data);
      setUnsupported(false);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setUnsupported(true);
      } else {
        setError('Khong tai duoc du lieu checkout.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        const branches = await availabilityService.listBranches(selectedRegion || 'all');
        setPickupBranches(branches);
        if (!pickupBranchId && branches.length > 0) setPickupBranchId(branches[0].id);
      } catch {
        setPickupBranches([]);
      }
    };
    void run();
  }, [selectedRegion, pickupBranchId, setPickupBranchId]);

  const total = useMemo(() => {
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0);
  }, [cart]);
  const finalTotal = Math.max(0, total - discountAmount);

  const requiresPrescription = (cart?.items ?? []).some((item) => Boolean(item.product?.requiresPrescription));
  const missingPrescription = requiresPrescription && prescriptionDraft.length === 0;

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponMessage('Vui long nhap ma coupon');
      return;
    }
    try {
      const res = await couponApi.validate(couponCode.trim());
      setDiscountAmount(Number(res?.discountAmount || 0));
      setCouponMessage(res?.valid ? 'Ap dung coupon thanh cong' : res?.message || 'Coupon khong hop le');
    } catch {
      setDiscountAmount(0);
      setCouponMessage('Coupon chua ho tro trong demo');
    }
  };

  const submitCheckout = async () => {
    const normalizedName = customerName.trim();
    const normalizedPhone = customerPhone.trim();
    const normalizedAddress = shippingAddress.trim();
    const normalizedCoupon = couponCode.trim();

    if (!normalizedName) {
      setError('Vui long nhap ten khach hang');
      return;
    }
    if (!normalizedPhone) {
      setError('Vui long nhap so dien thoai');
      return;
    }
    if (!paymentMethod) {
      setError('Vui long chon phuong thuc thanh toan');
      return;
    }
    if (fulfillmentMethod === 'DELIVERY' && !normalizedAddress) {
      setError('Vui long nhap dia chi giao hang');
      return;
    }
    if (fulfillmentMethod === 'PICKUP' && !pickupBranchId) {
      setError('Vui long chon chi nhanh nhan hang');
      return;
    }
    if (missingPrescription) {
      setError('Don hang co thuoc ke don. Vui long tai len toa thuoc.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await checkoutApi.submit({
        paymentMethod,
        couponCode: normalizedCoupon || undefined,
        customerName: normalizedName || undefined,
        customerPhone: normalizedPhone || undefined,
        shippingAddress: fulfillmentMethod === 'DELIVERY' ? (normalizedAddress || undefined) : `PICKUP:${pickupBranchId}`,
        note: `fulfillment=${fulfillmentMethod};delivery=${deliveryMethod};pickupBranch=${pickupBranchId || ''};prescriptionCount=${prescriptionDraft.length}`,
      });
      if (requiresPrescription && res.orderId) {
        prescriptionService.saveOrderReviewWaiting(res.orderId);
        prescriptionService.clearDraft();
        setPrescriptionDraft([]);
        res.status = 'WAITING_PRESCRIPTION_REVIEW';
      }
      setResult(res);
      setError(null);
      if (res.orderId) {
        userNotificationService.push({
          title: 'Dat hang thanh cong',
          message: `Don ${res.orderId} da duoc tao. He thong se gui email xac nhan neu backend email duoc bat.`,
          type: 'ORDER',
        });
      }
    } catch (e: any) {
      if (e?.response?.status === 401 || e?.response?.status === 403) {
        const redirect = `${location.pathname}${location.search}`;
        navigate(`${ROUTE_PATHS.LOGIN}?redirect=${encodeURIComponent(redirect)}`, { replace: true });
        return;
      }
      const backendMessage = e?.response?.data?.message;
      const normalizedMessage = Array.isArray(backendMessage)
        ? backendMessage.join(', ')
        : backendMessage;
      setError(normalizedMessage || 'Khong the tao don hang. Vui long thu lai.');
      userNotificationService.push({
        title: 'Dat hang that bai',
        message: 'Don hang chua duoc tao. Vui long thu lai.',
        type: 'SYSTEM',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <LoadingState />;
  if (unsupported) return <EmptyState title="Checkout chua ho tro trong demo" description="Backend checkout endpoint chua san sang." />;
  if (error && !cart) return <ErrorState title="Loi checkout" message={error} retry={load} />;

  const items = cart?.items ?? [];
  if (items.length === 0 && !result) {
    return (
      <div data-testid="public-checkout-page" className="public-checkout-page">
        <h1 className="text-2xl font-bold">Thanh toan</h1>
        <EmptyState title="Gio hang trong" description="Vui long them san pham truoc khi thanh toan." action={<Link to={ROUTE_PATHS.PRODUCTS}><AppButton>Den trang san pham</AppButton></Link>} />
      </div>
    );
  }

  return (
    <div data-testid="public-checkout-page" className="public-checkout-page">
      <h1 className="text-2xl font-bold">Thanh toan</h1>
      <div className="public-checkout-steps">
        <span className="public-checkout-step">1. Thong tin</span>
        <span className="public-checkout-step">2. Giao nhan</span>
        <span className="public-checkout-step">3. Thanh toan</span>
        <span className="public-checkout-step">4. Xac nhan</span>
      </div>

      <div className="public-checkout-layout">
        <div className="public-checkout-form">
          <div className="alert alert--warning mb-3 text-xs">
            {PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE} He thong se xac nhan ton kho o backend khi tao don.
          </div>

          <div className="public-checkout-section-title">Thong tin khach hang</div>
          <div className="grid gap-3 sm:grid-cols-2">
          <input data-testid="checkout-customer-name-input" className="rounded border px-3 py-2" placeholder="Ten khach hang" value={customerName} onChange={(e) => { setCustomerName(e.target.value); if (error) setError(null); }} />
          <input data-testid="checkout-phone-input" className="rounded border px-3 py-2" placeholder="So dien thoai" value={customerPhone} onChange={(e) => { setCustomerPhone(e.target.value); if (error) setError(null); }} />
          </div>

          <div className="mt-4 public-checkout-section-title">Phuong thuc giao nhan</div>
          <div className="public-choice-grid">
            <button
              type="button"
              className={`public-choice-card ${fulfillmentMethod === 'DELIVERY' ? 'public-choice-card--active' : ''}`}
              onClick={() => setFulfillmentMethod('DELIVERY')}
            >
              <strong>Giao tan noi</strong>
              <p className="text-xs">Phu hop don can giao nhanh</p>
            </button>
            <button
              type="button"
              className={`public-choice-card ${fulfillmentMethod === 'PICKUP' ? 'public-choice-card--active' : ''}`}
              onClick={() => setFulfillmentMethod('PICKUP')}
            >
              <strong>Nhan tai chi nhanh</strong>
              <p className="text-xs">Tiet kiem phi va chu dong thoi gian</p>
            </button>
          </div>

          <div className="mt-3 public-choice-grid">
            <button
              type="button"
              className={`public-choice-card ${deliveryMethod === 'STANDARD' ? 'public-choice-card--active' : ''}`}
              onClick={() => setDeliveryMethod('STANDARD')}
            >
              <strong>Giao tieu chuan</strong>
            </button>
            <button
              type="button"
              className={`public-choice-card ${deliveryMethod === 'EXPRESS' ? 'public-choice-card--active' : ''}`}
              onClick={() => setDeliveryMethod('EXPRESS')}
            >
              <strong>Giao nhanh</strong>
            </button>
          </div>

          {fulfillmentMethod === 'DELIVERY' ? (
            <input data-testid="checkout-address-input" className="mt-3 rounded border px-3 py-2" placeholder="Dia chi giao hang" value={shippingAddress} onChange={(e) => { setShippingAddress(e.target.value); if (error) setError(null); }} />
          ) : (
            <select
              data-testid="checkout-pickup-branch-select"
              className="mt-3 rounded border px-3 py-2"
              value={pickupBranchId}
              onChange={(e) => setPickupBranchId(e.target.value)}
            >
              {pickupBranches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
          )}

          <div className="mt-4 public-checkout-section-title">Phuong thuc thanh toan</div>
          <div className="public-choice-grid">
            {[
              { value: 'COD', label: 'COD - Thanh toan khi nhan hang' },
              { value: 'VNPAY', label: 'VNPAY (sandbox)' },
              { value: 'MOMO', label: 'MOMO (sandbox)' },
              { value: 'ZALOPAY', label: 'ZALOPAY (sandbox)' },
              { value: 'MOCK', label: 'MOCK' },
            ].map((method) => (
              <button
                key={method.value}
                type="button"
                className={`public-choice-card ${paymentMethod === method.value ? 'public-choice-card--active' : ''}`}
                onClick={() => setPaymentMethod(method.value)}
              >
                <strong>{method.label}</strong>
              </button>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <input data-testid="coupon-input" className="flex-1 rounded border px-3 py-2" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Nhap ma coupon" />
            <AppButton data-testid="apply-coupon-button" variant="outline" onClick={applyCoupon}>Ap dung</AppButton>
          </div>
          {couponMessage && <p className="text-xs text-muted-foreground">{couponMessage}</p>}
          {requiresPrescription && (
            <div className="alert alert--warning mt-3 space-y-2">
              <p className="text-xs">Tai anh toa thuoc (bat buoc voi thuoc ke don)</p>
              <input
                data-testid="checkout-prescription-upload-input"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files?.length) setPrescriptionDraft(prescriptionService.addDraftFiles(e.target.files));
                }}
              />
              {prescriptionDraft.length > 0 && (
                <div className="space-y-1 text-xs">
                  {prescriptionDraft.map((item) => (
                    <div key={item.id} className="flex items-center justify-between">
                      <span>{item.name}</span>
                      <button type="button" className="btn btn--ghost text-red-600" onClick={() => setPrescriptionDraft(prescriptionService.removeDraftFile(item.id))}>
                        Xoa
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <div data-testid="checkout-error-message" className="alert alert--danger mt-3">{error}</div>}
          <AppButton className="brand-btn public-checkout-final-cta mt-4" data-testid="checkout-submit-button" onClick={submitCheckout} loading={submitting} disabled={missingPrescription}>Dat hang</AppButton>
        </div>

        <aside data-testid="checkout-summary" className="public-checkout-summary space-y-2 text-sm">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span>{item.productName || item.product?.name || item.productId} x {item.quantity}</span>
              <span>{formatCurrencyVnd(item.lineTotal ?? item.quantity * item.unitPrice)}</span>
            </div>
          ))}
          <div className="border-t pt-2 font-bold">Tong: {formatCurrencyVnd(total)}</div>
          {discountAmount > 0 && <div className="text-xs text-emerald-700">Giam gia: -{formatCurrencyVnd(discountAmount)}</div>}
          <div data-testid="checkout-final-total" className="font-bold text-sky-700">Thanh toan: {formatCurrencyVnd(finalTotal)}</div>
          <div className="text-xs text-slate-500">Nhan hang: {fulfillmentMethod === 'DELIVERY' ? 'Giao tan noi' : 'Nhan tai chi nhanh'} | Van chuyen: {deliveryMethod}</div>
          {requiresPrescription && (
            <div data-testid="checkout-prescription-warning" className="alert alert--warning text-xs">
              Don hang co thuoc ke don, can toa thuoc de duoc si xac minh.
            </div>
          )}
          <div data-testid="checkout-final-inventory-warning" className="alert alert--warning text-xs">{PUBLIC_AVAILABILITY_UNAVAILABLE_MESSAGE}</div>
        </aside>
      </div>

      {result && (
        <AppCard>
          <div data-testid="checkout-success-message" className="font-medium text-green-700">Tao don hang thanh cong.</div>
          {result.orderId && <div data-testid="checkout-order-code" className="mt-2 text-sm text-slate-700">Ma don: {result.orderId}</div>}
          {result.status && <div data-testid="checkout-order-status" className="mt-1 text-sm text-amber-700">Trang thai: {result.status}</div>}
          {result.paymentUrl && (
            <a data-testid="checkout-payment-link" href={result.paymentUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-blue-600 underline">
              Mo URL thanh toan
            </a>
          )}
          {result.orderId && <Link className="mt-2 inline-block text-sm underline" to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', result.orderId)}>Xem chi tiet don hang</Link>}
        </AppCard>
      )}
    </div>
  );
};

export default CheckoutPage;
