import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppButton, AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi, checkoutApi, couponApi } from '@services/commerce/commerce.api';
import type { Cart } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatCurrencyVnd } from '@utils/formatters';

const CheckoutPage: React.FC = () => {
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ orderId?: string; paymentUrl?: string; status?: string } | null>(null);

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
    load();
  }, []);

  const total = useMemo(() => {
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0);
  }, [cart]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponMessage('Vui long nhap ma coupon');
      return;
    }
    try {
      const res = await couponApi.validate(couponCode.trim());
      setCouponMessage(res?.valid ? 'Ap dung coupon thanh cong' : res?.message || 'Coupon khong hop le');
    } catch {
      setCouponMessage('Coupon chua ho tro trong demo');
    }
  };

  const submitCheckout = async () => {
    if (!paymentMethod) {
      setError('Vui long chon phuong thuc thanh toan');
      return;
    }
    try {
      setSubmitting(true);
      const res = await checkoutApi.submit({
        paymentMethod,
        couponCode: couponCode || undefined,
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        shippingAddress: shippingAddress || undefined,
      });
      setResult(res);
      setError(null);
    } catch {
      setError('Khong the tao don hang. Vui long thu lai.');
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
      <div data-testid="public-checkout-page" className="space-y-4">
        <h1 className="text-2xl font-bold">Thanh toan</h1>
        <EmptyState title="Gio hang trong" description="Vui long them san pham truoc khi thanh toan." action={<Link to={ROUTE_PATHS.PRODUCTS}><AppButton>Den trang san pham</AppButton></Link>} />
      </div>
    );
  }

  return (
    <div data-testid="public-checkout-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Thanh toan</h1>

      <AppCard>
        <div data-testid="checkout-summary" className="space-y-2 text-sm">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between">
              <span>{item.productName || item.product?.name || item.productId} x {item.quantity}</span>
              <span>{formatCurrencyVnd(item.lineTotal ?? item.quantity * item.unitPrice)}</span>
            </div>
          ))}
          <div className="pt-2 border-t font-bold">Tong: {formatCurrencyVnd(total)}</div>
        </div>

        <div className="mt-4 grid gap-3">
          <input data-testid="checkout-customer-name-input" className="border rounded px-3 py-2" placeholder="Tên khách hàng" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          <input data-testid="checkout-phone-input" className="border rounded px-3 py-2" placeholder="Số điện thoại" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          <input data-testid="checkout-address-input" className="border rounded px-3 py-2" placeholder="Địa chỉ giao hàng" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} />
          <select data-testid="checkout-payment-method-select" className="border rounded px-3 py-2" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="COD">COD - Thanh toan khi nhan hang</option>
            <option value="MOCK">MOCK</option>
            <option value="VNPAY">VNPAY (sandbox)</option>
            <option value="MOMO">MOMO (sandbox)</option>
            <option value="ZALOPAY">ZALOPAY (sandbox)</option>
          </select>

          <div className="flex gap-2">
            <input data-testid="coupon-input" className="border rounded px-3 py-2 flex-1" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Nhap ma coupon" />
            <AppButton data-testid="apply-coupon-button" variant="outline" onClick={applyCoupon}>Ap dung</AppButton>
          </div>
          {couponMessage && <p className="text-xs text-muted-foreground">{couponMessage}</p>}

            <AppButton data-testid="checkout-submit-button" onClick={submitCheckout} loading={submitting}>Dat hang</AppButton>
        </div>
      </AppCard>

      {result && (
        <AppCard>
          <div data-testid="checkout-success-message" className="font-medium text-green-700">Tao don hang thanh cong.</div>
          {result.orderId && <div data-testid="checkout-order-code" className="mt-2 text-sm text-slate-700">Ma don: {result.orderId}</div>}
          {result.paymentUrl && (
            <a data-testid="checkout-payment-link" href={result.paymentUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm inline-block mt-2">
              Mo URL thanh toan
            </a>
          )}
          <p className="mt-2 text-sm text-muted-foreground">
            Trang thai thanh toan phai duoc xac nhan tu backend. Neu chua xac nhan: "Dang cho xac nhan thanh toan".
          </p>
          {result.orderId && <Link className="text-sm underline mt-2 inline-block" to={ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', result.orderId)}>Xem chi tiet don hang</Link>}
        </AppCard>
      )}

      {error && <div data-testid="checkout-error-message"><ErrorState title="Loi" message={error} /></div>}
    </div>
  );
};

export default CheckoutPage;

