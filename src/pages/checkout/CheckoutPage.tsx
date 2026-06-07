import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppButton, AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi, checkoutApi, couponApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatCurrencyVnd } from '@utils/formatters';
import { usePublicSession } from '@stores/public-session.store';
import { availabilityService } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { prescriptionService } from '@services/public/prescription.service';
import { userNotificationService } from '@services/public/user-notification.service';
import { sendOrderSuccessEmail } from '@services/email/email.service';
import { useSeo } from '@hooks/useSeo';
import { useTranslation } from 'react-i18next';

const CheckoutPage: React.FC = () => {
  const { t } = useTranslation('public');
  useSeo(t('publicCheckout.seoTitle'), t('publicCheckout.seoDescription'));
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
  const [emailWarning, setEmailWarning] = useState('');
  const [result, setResult] = useState<{ orderId?: string; orderCode?: string; paymentUrl?: string; status?: string; totalAmount?: number; createdAt?: string } | null>(null);
  const [prescriptionDraft, setPrescriptionDraft] = useState(prescriptionService.getDraft());
  const { selectedRegion, pickupBranchId, setPickupBranchId } = usePublicSession();
  const navigate = useNavigate();
  const location = useLocation();

  const load = useCallback(async () => {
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
        setError(t('publicCheckout.messages.loadFailed'));
      }
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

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
      setCouponMessage(t('publicCheckout.messages.enterCoupon'));
      return;
    }
    try {
      const res = await couponApi.validate(couponCode.trim());
      setDiscountAmount(Number(res?.discountAmount || 0));
      setCouponMessage(res?.valid ? t('publicCheckout.messages.couponApplied') : res?.message || t('publicCheckout.messages.invalidCoupon'));
    } catch {
      setDiscountAmount(0);
      setCouponMessage(t('publicCheckout.messages.couponUnsupported'));
    }
  };

  const submitCheckout = async () => {
    const normalizedName = customerName.trim();
    const normalizedPhone = customerPhone.trim();
    const normalizedAddress = shippingAddress.trim();
    const normalizedCoupon = couponCode.trim();

    if (!normalizedName) return setError(t('publicCheckout.validation.customerName'));
    if (!normalizedPhone) return setError(t('publicCheckout.validation.customerPhone'));
    if (!paymentMethod) return setError(t('publicCheckout.validation.paymentMethod'));
    if (fulfillmentMethod === 'DELIVERY' && !normalizedAddress) return setError(t('publicCheckout.validation.shippingAddress'));
    if (fulfillmentMethod === 'PICKUP' && !pickupBranchId) return setError(t('publicCheckout.validation.pickupBranch'));
    if (missingPrescription) return setError(t('publicCheckout.validation.prescriptionRequired'));

    try {
      setSubmitting(true);
      setEmailWarning('');
      const res = await checkoutApi.submit({
        cartId: cart?.id,
        branchId: pickupBranchId,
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
        try {
          await sendOrderSuccessEmail({
            full_name: normalizedName,
            order_code: res.orderCode || res.orderId,
            total_amount: formatCurrencyVnd(res.totalAmount ?? finalTotal),
            created_at: res.createdAt || new Date().toISOString(),
            order_status: res.status || 'PENDING',
          });
        } catch (emailError) {
          console.error('Order success email failed', emailError);
          setEmailWarning('Email thong bao co the duoc gui cham hoac chua gui duoc.');
        }
        userNotificationService.push({
          title: t('publicCheckout.messages.orderSuccessTitle'),
          message: t('publicCheckout.messages.orderSuccessBody', { orderId: res.orderId }),
          type: 'ORDER',
        });
        navigate(ROUTE_PATHS.MY_ACCOUNT, {
          state: {
            orderPlaced: true,
            orderId: res.orderId,
            orderCode: res.orderCode || res.orderId,
            orderStatus: res.status || 'PENDING',
          },
          replace: true,
        });
      }
    } catch (e: any) {
      if (e?.response?.status === 401 || e?.response?.status === 403) {
        const redirect = `${location.pathname}${location.search}`;
        navigate(`${ROUTE_PATHS.LOGIN}?redirect=${encodeURIComponent(redirect)}`, { replace: true });
        return;
      }
      const backendMessage = e?.response?.data?.message;
      const normalizedMessage = Array.isArray(backendMessage) ? backendMessage.join(', ') : backendMessage;
      setError(normalizedMessage || t('publicCheckout.messages.submitFailed'));
      userNotificationService.push({
        title: t('publicCheckout.messages.orderFailedTitle'),
        message: t('publicCheckout.messages.orderFailedBody'),
        type: 'SYSTEM',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) return <LoadingState />;
  if (unsupported) return <EmptyState title={t('publicCheckout.empty.unsupportedTitle')} description={t('publicCheckout.empty.unsupportedDescription')} />;
  if (error && !cart) return <ErrorState title={t('publicCheckout.messages.errorTitle')} message={error} retry={load} />;

  const items = cart?.items ?? [];
  if (items.length === 0 && !result) {
    return (
      <div data-testid='public-checkout-page' className='public-checkout-page'>
        <h1 className='text-2xl font-bold'>{t('publicCheckout.title')}</h1>
        <EmptyState
          title={t('publicCheckout.empty.cartEmptyTitle')}
          description={t('publicCheckout.empty.cartEmptyDescription')}
          action={<Link to={ROUTE_PATHS.PRODUCTS}><AppButton className='btn btn--primary'>{t('publicCheckout.actions.goProducts')}</AppButton></Link>}
        />
      </div>
    );
  }

  return (
    <div data-testid='public-checkout-page' className='public-checkout-page'>
      <h1 className='text-2xl font-bold'>{t('publicCheckout.title')}</h1>
      <div className='public-checkout-steps'>
        <span className='public-checkout-step'>{t('publicCheckout.steps.info')}</span>
        <span className='public-checkout-step'>{t('publicCheckout.steps.delivery')}</span>
        <span className='public-checkout-step'>{t('publicCheckout.steps.payment')}</span>
        <span className='public-checkout-step'>{t('publicCheckout.steps.confirm')}</span>
      </div>

      <div className='public-checkout-layout'>
        <div className='public-checkout-form'>
          <div className='public-checkout-section-title'>{t('publicCheckout.sections.customerInfo')}</div>
          <div className='grid gap-3 sm:grid-cols-2'>
            <input data-testid='checkout-customer-name-input' className='rounded border px-3 py-2' placeholder={t('publicCheckout.placeholders.customerName')} value={customerName} onChange={(e) => { setCustomerName(e.target.value); if (error) setError(null); }} />
            <input data-testid='checkout-phone-input' className='rounded border px-3 py-2' placeholder={t('publicCheckout.placeholders.customerPhone')} value={customerPhone} onChange={(e) => { setCustomerPhone(e.target.value); if (error) setError(null); }} />
          </div>

          <div className='mt-4 public-checkout-section-title'>{t('publicCheckout.sections.fulfillment')}</div>
          <div className='public-choice-grid'>
            <button type='button' className={`public-choice-card ${fulfillmentMethod === 'DELIVERY' ? 'public-choice-card--active' : ''}`} onClick={() => setFulfillmentMethod('DELIVERY')}>
              <strong>{t('publicCheckout.fulfillment.delivery')}</strong>
              <p className='text-xs'>{t('publicCheckout.fulfillment.deliveryDesc')}</p>
            </button>
            <button type='button' className={`public-choice-card ${fulfillmentMethod === 'PICKUP' ? 'public-choice-card--active' : ''}`} onClick={() => setFulfillmentMethod('PICKUP')}>
              <strong>{t('publicCheckout.fulfillment.pickup')}</strong>
              <p className='text-xs'>{t('publicCheckout.fulfillment.pickupDesc')}</p>
            </button>
          </div>

          <div className='mt-3 public-choice-grid'>
            <button type='button' className={`public-choice-card ${deliveryMethod === 'STANDARD' ? 'public-choice-card--active' : ''}`} onClick={() => setDeliveryMethod('STANDARD')}><strong>{t('publicCheckout.deliveryMethod.standard')}</strong></button>
            <button type='button' className={`public-choice-card ${deliveryMethod === 'EXPRESS' ? 'public-choice-card--active' : ''}`} onClick={() => setDeliveryMethod('EXPRESS')}><strong>{t('publicCheckout.deliveryMethod.express')}</strong></button>
          </div>

          {fulfillmentMethod === 'DELIVERY' ? (
            <input data-testid='checkout-address-input' className='mt-3 rounded border px-3 py-2' placeholder={t('publicCheckout.placeholders.shippingAddress')} value={shippingAddress} onChange={(e) => { setShippingAddress(e.target.value); if (error) setError(null); }} />
          ) : (
            <select data-testid='checkout-pickup-branch-select' className='mt-3 rounded border px-3 py-2' value={pickupBranchId} onChange={(e) => setPickupBranchId(e.target.value)}>
              <option value='' disabled>
                {pickupBranches.length ? t('publicCheckout.placeholders.pickupBranch') : t('publicCheckout.states.noPickupBranch')}
              </option>
              {pickupBranches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
          )}

          <div className='mt-4 public-checkout-section-title'>{t('publicCheckout.sections.paymentMethod')}</div>
          <div className='public-choice-grid'>
            {[
              { value: 'COD', label: t('publicCheckout.payment.cod') },
              { value: 'VNPAY', label: t('publicCheckout.payment.vnpay') },
              { value: 'MOMO', label: t('publicCheckout.payment.momo') },
              { value: 'ZALOPAY', label: t('publicCheckout.payment.zalopay') },
              { value: 'MOCK', label: t('publicCheckout.payment.mock') },
            ].map((method) => (
              <button key={method.value} type='button' className={`public-choice-card ${paymentMethod === method.value ? 'public-choice-card--active' : ''}`} onClick={() => setPaymentMethod(method.value)}>
                <strong>{method.label}</strong>
              </button>
            ))}
          </div>

          <div className='mt-4 flex gap-2 public-checkout-coupon-row'>
            <input data-testid='coupon-input' className='flex-1 rounded border px-3 py-2' value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder={t('publicCheckout.placeholders.coupon')} />
            <AppButton data-testid='apply-coupon-button' variant='outline' className='btn btn--outline public-checkout-apply-btn' onClick={applyCoupon}>{t('publicCheckout.actions.applyCoupon')}</AppButton>
          </div>
          {couponMessage && <p className='text-xs text-muted-foreground'>{couponMessage}</p>}

          {requiresPrescription && (
            <div className='alert alert--warning mt-3 space-y-2'>
              <p className='text-xs'>{t('publicCheckout.prescription.uploadHint')}</p>
              <input data-testid='checkout-prescription-upload-input' type='file' accept='image/*' multiple onChange={(e) => { if (e.target.files?.length) setPrescriptionDraft(prescriptionService.addDraftFiles(e.target.files)); }} />
              {prescriptionDraft.length > 0 && (
                <div className='space-y-1 text-xs'>
                  {prescriptionDraft.map((item) => (
                    <div key={item.id} className='flex items-center justify-between'>
                      <span>{item.name}</span>
                      <button type='button' className='btn btn--danger public-checkout-remove-file-btn' onClick={() => setPrescriptionDraft(prescriptionService.removeDraftFile(item.id))}>{t('actions.delete')}</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <div data-testid='checkout-error-message' className='alert alert--danger mt-3'>{error}</div>}
          <AppButton className='btn btn--primary public-checkout-final-cta mt-4' data-testid='checkout-submit-button' onClick={submitCheckout} loading={submitting} disabled={missingPrescription}>{t('publicCheckout.actions.placeOrder')}</AppButton>
        </div>

        <aside data-testid='checkout-summary' className='public-checkout-summary space-y-2 text-sm'>
          {items.map((item) => (
            <div key={item.id} className='flex justify-between'>
              <span>{item.productName || item.product?.name || item.productId} x {item.quantity}</span>
              <span>{formatCurrencyVnd(item.lineTotal ?? item.quantity * item.unitPrice)}</span>
            </div>
          ))}
          <div className='border-t pt-2 font-bold'>{t('publicCheckout.summary.total')}: {formatCurrencyVnd(total)}</div>
          {discountAmount > 0 && <div className='text-xs text-emerald-700'>{t('publicCheckout.summary.discount')}: -{formatCurrencyVnd(discountAmount)}</div>}
          <div data-testid='checkout-final-total' className='font-bold text-sky-700'>{t('publicCheckout.summary.pay')}: {formatCurrencyVnd(finalTotal)}</div>
          <div className='text-xs text-slate-500'>
            {t('publicCheckout.summary.receive')}: {fulfillmentMethod === 'DELIVERY' ? t('publicCheckout.fulfillment.delivery') : t('publicCheckout.fulfillment.pickup')} | {t('publicCheckout.summary.shipping')}: {deliveryMethod}
          </div>
          {requiresPrescription && <div data-testid='checkout-prescription-warning' className='alert alert--warning text-xs'>{t('publicCheckout.prescription.warning')}</div>}
        </aside>
      </div>

      {result && (
        <AppCard>
          <div data-testid='checkout-success-message' className='font-medium text-green-700'>{t('publicCheckout.messages.createdSuccess')}</div>
          {emailWarning && <div data-testid='checkout-email-warning' className='mt-2 text-sm text-amber-700'>{emailWarning}</div>}
          {result.orderId && <div data-testid='checkout-order-code' className='mt-2 text-sm text-slate-700'>{t('publicCheckout.messages.orderCode')}: {result.orderCode || result.orderId}</div>}
          {result.status && <div data-testid='checkout-order-status' className='mt-1 text-sm text-amber-700'>{t('publicCheckout.messages.status')}: {result.status}</div>}
          {result.paymentUrl && <a data-testid='checkout-payment-link' href={result.paymentUrl} target='_blank' rel='noreferrer' className='mt-2 inline-block text-sm text-blue-600 underline'>{t('publicCheckout.actions.openPaymentUrl')}</a>}
          {result.orderId && <Link className='mt-2 inline-block text-sm underline' to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', result.orderId)}>{t('publicCheckout.actions.viewOrderDetail')}</Link>}
        </AppCard>
      )}
    </div>
  );
};

export default CheckoutPage;

