import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Steps, Input, Select, Button, Typography, Space, Divider, message } from 'antd';
import { 
  UserOutlined, 
  EnvironmentOutlined, 
  ShopOutlined, 
  ThunderboltOutlined,
  CheckCircleFilled,
  CreditCardOutlined,
  TruckOutlined,
  TagOutlined,
  InfoCircleOutlined,
  FileTextOutlined,
  WalletOutlined
} from '@ant-design/icons';
import { EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi, checkoutApi, couponApi, normalizeCheckoutResponse, orderApi } from '@services/commerce/commerce.api';
import type { Cart, NormalizedCheckoutSuccess } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatCurrencyVnd } from '@utils/formatters';
import { usePublicSession } from '@stores/public-session.store';
import { useCartState } from '@stores/cart.store';
import { availabilityService } from '@services/public/availability.service';
import type { Branch } from '@services/operation/operation.types';
import { prescriptionService } from '@services/public/prescription.service';
import { userNotificationService } from '@services/public/user-notification.service';
import { sendOrderSuccessEmail } from '@services/email/email.service';
import { useSeo } from '@hooks/useSeo';
import { useTranslation } from 'react-i18next';
import ProductImage from '@components/public/ProductImage';
import { getProductImageUrl } from '@services/catalog/catalog.utils';

const { Title, Text } = Typography;
const { Option } = Select;

const DEFAULT_BRANCH_ID = '11111111-1111-1111-1111-111111111111';
const DEFAULT_WAREHOUSE_ID = '33333333-3333-3333-3333-333333333333';
const CHECKOUT_SUCCESS_REDIRECT_DELAY_MS = 400;

const createCheckoutRequestId = () => {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `checkout-${globalThis.crypto.randomUUID()}`;
  }
  return `checkout-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
};

const FormSelectBox = ({ icon, label, placeholder, value, onChange, options }: any) => (
  <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #e8e8e8', borderRadius: 8, padding: '4px 12px', flex: 1, backgroundColor: '#fff' }}>
    <div style={{ marginRight: 12, display: 'flex', color: '#1677ff', fontSize: 24 }}>
      {icon}
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 12, color: '#000', fontWeight: 'bold', marginBottom: -4, marginTop: 4 }}>{label}</div>
      <Select 
        bordered={false} 
        style={{ width: '100%', marginLeft: -11 }} 
        placeholder={placeholder} 
        value={value} 
        onChange={onChange}
      >
        {options.map((opt: any) => <Option key={opt.value} value={opt.value}>{opt.label}</Option>)}
      </Select>
    </div>
  </div>
);

const SelectableCard = ({ active, title, subtitle, icon, onClick, disabled = false }: any) => (
  <div
    onClick={disabled ? undefined : onClick}
    style={{
      border: active ? '1px solid #1677ff' : '1px solid #e8e8e8',
      backgroundColor: active ? '#f0f5ff' : '#fff',
      borderRadius: 12,
      padding: '16px',
      cursor: disabled ? 'not-allowed' : 'pointer',
      position: 'relative',
      opacity: disabled ? 0.5 : 1,
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      transition: 'all 0.2s'
    }}
  >
    {active && <CheckCircleFilled style={{ position: 'absolute', top: 12, right: 12, color: '#1677ff', fontSize: 18 }} />}
    <div style={{ display: 'flex', flexShrink: 0 }}>{icon}</div>
    <div>
      <div style={{ color: '#000', fontWeight: 500 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: '#000', fontWeight: 'normal' }}>{subtitle}</div>}
    </div>
  </div>
);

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
  
  const [shippingAddressDetail, setShippingAddressDetail] = useState('');
  const [province, setProvince] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [ward, setWard] = useState<string | null>(null);
  
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [deliveryMethod, setDeliveryMethod] = useState<'STANDARD' | 'EXPRESS'>('STANDARD');
  const [pickupBranches, setPickupBranches] = useState<Branch[]>([]);
  
  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ orderId?: string; orderCode?: string; paymentUrl?: string; status?: string; totalAmount?: number; createdAt?: string } | null>(null);
  const [prescriptionDraft, setPrescriptionDraft] = useState(prescriptionService.getDraft());
  const { selectedRegion, pickupBranchId, setPickupBranchId } = usePublicSession();
  const { clearCartState, refreshCart } = useCartState();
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
        const activeBranches = branches.filter((b) => b.status === 'ACTIVE');
        setPickupBranches(activeBranches);
        
        const isCurrentActive = activeBranches.some(b => b.id === pickupBranchId);
        if (!pickupBranchId || !isCurrentActive) {
          const defaultActive = activeBranches.find(b => b.id === DEFAULT_BRANCH_ID);
          setPickupBranchId(defaultActive?.id || activeBranches[0]?.id || DEFAULT_BRANCH_ID);
        }
      } catch {
        setPickupBranches([]);
        setPickupBranchId(DEFAULT_BRANCH_ID);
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
      message.warning(t('publicCheckout.messages.enterCoupon'));
      return;
    }
    try {
      const res = await couponApi.validate(couponCode.trim());
      setDiscountAmount(Number(res?.discountAmount || 0));
      message.success(res?.valid ? t('publicCheckout.messages.couponApplied') : res?.message || t('publicCheckout.messages.invalidCoupon'));
    } catch {
      setDiscountAmount(0);
      message.error(t('publicCheckout.messages.couponUnsupported'));
    }
  };

  const submitCheckout = async (event?: React.MouseEvent<HTMLElement>) => {
    event?.preventDefault();
    if (submitting || !cart) return;

    const normalizedName = customerName.trim();
    const normalizedPhone = customerPhone.trim();
    
    const addressParts = [shippingAddressDetail.trim(), ward, district, province].filter(Boolean);
    const normalizedAddress = addressParts.join(', ');
    
    const normalizedCoupon = couponCode.trim();

    if (!normalizedName) return message.error(t('publicCheckout.validation.customerName'));
    if (!normalizedPhone) return message.error(t('publicCheckout.validation.customerPhone'));
    if (!paymentMethod) return message.error(t('publicCheckout.validation.paymentMethod'));
    if (fulfillmentMethod === 'DELIVERY' && !normalizedAddress) return message.error(t('publicCheckout.validation.shippingAddress'));
    if (fulfillmentMethod === 'PICKUP' && !pickupBranchId) return message.error(t('publicCheckout.validation.pickupBranch'));
    if (missingPrescription) return message.error(t('publicCheckout.validation.prescriptionRequired'));

    let checkoutSucceeded = false;
    const clientRequestId = createCheckoutRequestId();

    const resolveOrderPayload = (payload: any): NormalizedCheckoutSuccess | null => {
      const resolved = normalizeCheckoutResponse(payload);
      if (!resolved) return null;
      return {
        ...resolved,
        totalAmount: resolved.totalAmount || finalTotal,
      };
    };

    const runPostCheckoutSideEffects = (resolved: NormalizedCheckoutSuccess, orderStatus: string, orderCode: string, actualOrderId?: string) => {
      void Promise.resolve()
        .then(async () => {
          userNotificationService.push({
            title: t('publicCheckout.messages.orderSuccessTitle'),
            message: t('publicCheckout.messages.orderSuccessBody', { orderId: actualOrderId || orderCode }),
            type: 'ORDER',
          });

          await sendOrderSuccessEmail({
            full_name: normalizedName,
            order_code: orderCode || actualOrderId,
            total_amount: formatCurrencyVnd(resolved.totalAmount ?? finalTotal),
            created_at: resolved.createdAt || new Date().toISOString(),
            order_status: orderStatus,
          });
        })
        .catch((sideEffectError) => {
          console.warn('Checkout success side effect failed', sideEffectError);
        });

      void refreshCart().catch((refreshError) => {
        console.warn('Checkout refresh cart failed', refreshError);
      });
    };

    const completeSuccessfulCheckout = (resolved: NormalizedCheckoutSuccess | null) => {
      if (!resolved) return false;

      checkoutSucceeded = true;
      const actualOrderId = resolved.orderId;
      const orderCode = resolved.orderNo || actualOrderId;
      const orderStatus = resolved.status || 'PENDING';

      if (actualOrderId && requiresPrescription) {
        prescriptionService.saveOrderReviewWaiting(actualOrderId);
        prescriptionService.clearDraft();
      }
      setPrescriptionDraft([]);
      clearCartState();
      setCart(null);

      setResult({
        orderId: actualOrderId,
        orderCode,
        status: orderStatus,
        totalAmount: resolved.totalAmount,
        createdAt: resolved.createdAt,
      });
      setError(null);

      message.success(resolved.message || t('publicCheckout.messages.orderSuccessTitle'));
      const successDestination = orderCode
        ? ROUTE_PATHS.CHECKOUT_SUCCESS.replace(':orderNo', encodeURIComponent(orderCode))
        : ROUTE_PATHS.MY_ORDER_DETAIL.replace(':id', encodeURIComponent(actualOrderId || ''));

      window.setTimeout(() => {
        navigate(successDestination, {
          state: {
            orderPlaced: true,
            orderId: actualOrderId,
            createdOrderId: actualOrderId,
            orderCode,
            orderStatus,
          },
          replace: true,
        });
      }, CHECKOUT_SUCCESS_REDIRECT_DELAY_MS);

      runPostCheckoutSideEffects(resolved, orderStatus, orderCode || actualOrderId || '', actualOrderId);
      return true;
    };

    const recoverTimedOutOrder = async () => {
      try {
        const recentOrders = await orderApi.listMy({ page: 1, limit: 20 });
        const recoveredOrder = recentOrders.items.find((item) => {
          const orderNote = String(item.note ?? '');
          const createdAt = item.createdAt ? new Date(item.createdAt).getTime() : 0;
          const withinRecoveryWindow = createdAt > Date.now() - 10 * 60 * 1000;
          return orderNote.includes(`clientRequestId=${clientRequestId}`) && withinRecoveryWindow;
        });
        return recoveredOrder
          ? resolveOrderPayload({
              order: recoveredOrder,
              orderId: recoveredOrder.id,
              orderNo: recoveredOrder.orderNo ?? recoveredOrder.code,
              status: recoveredOrder.status,
              totalAmount: recoveredOrder.totalAmount,
              createdAt: recoveredOrder.createdAt,
              message: t('publicCheckout.messages.orderSuccessTitle'),
            })
          : null;
      } catch {
        return null;
      }
    };

    try {
      setSubmitting(true);
      const payloadBranchId = fulfillmentMethod === 'PICKUP' ? (pickupBranchId || DEFAULT_BRANCH_ID) : DEFAULT_BRANCH_ID;
      
      const res = await checkoutApi.submit({
        cartId: cart?.id,
        branchId: payloadBranchId,
        paymentMethod,
        couponCode: normalizedCoupon || undefined,
        customerName: normalizedName || undefined,
        customerPhone: normalizedPhone || undefined,
        shippingAddress: fulfillmentMethod === 'DELIVERY' ? (normalizedAddress || undefined) : `PICKUP:${payloadBranchId}`,
        note: `fulfillment=${fulfillmentMethod};delivery=${deliveryMethod};pickupBranch=${payloadBranchId};prescriptionCount=${prescriptionDraft.length}`,
        clientRequestId,
      });
      const resolved = resolveOrderPayload(res);
      if (completeSuccessfulCheckout(resolved)) return;
    } catch (e: any) {
      if (checkoutSucceeded) return;
      const resolved = resolveOrderPayload(e);
      if (completeSuccessfulCheckout(resolved)) return;

      if (e?.code === 'ECONNABORTED' || /timeout/i.test(String(e?.message || ''))) {
        const recovered = await recoverTimedOutOrder();
        if (completeSuccessfulCheckout(recovered)) return;
      }

      if (e?.response?.status === 401 || e?.response?.status === 403) {
        const redirect = `${location.pathname}${location.search}`;
        navigate(`${ROUTE_PATHS.LOGIN}?redirect=${encodeURIComponent(redirect)}`, { replace: true });
        return;
      }
      const backendMessage = e?.response?.data?.message;
      const normalizedMessage = Array.isArray(backendMessage) ? backendMessage.join(', ') : backendMessage;
      message.error(normalizedMessage || t('publicCheckout.messages.submitFailed'));
    } finally {
      if (!checkoutSucceeded) {
        setSubmitting(false);
      }
    }
  };

  if (isLoading) return <LoadingState />;
  if (unsupported) return <EmptyState title={t('publicCheckout.empty.unsupportedTitle')} description={t('publicCheckout.empty.unsupportedDescription')} />;
  if (error && !cart) return <ErrorState title={t('publicCheckout.messages.errorTitle')} message={error} retry={load} />;

  const items = cart?.items ?? [];
  if (items.length === 0 && !result) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px' }}>
        <Title level={2}>{t('publicCheckout.title')}</Title>
        <EmptyState
          title={t('publicCheckout.empty.cartEmptyTitle')}
          description={t('publicCheckout.empty.cartEmptyDescription')}
          action={<Link to={ROUTE_PATHS.PRODUCTS}><Button type="primary">{t('publicCheckout.actions.goProducts')}</Button></Link>}
        />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px' }}>
      <Title level={2} style={{ marginBottom: 32 }}>{t('publicCheckout.title') || 'Thanh toán'}</Title>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            
            {/* Thông tin khách hàng */}
            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.customerInfo') || 'Thông tin khách hàng'}
              </div>
              <Row gutter={24}>
                <Col span={12}>
                  <div style={{ marginBottom: 8 }}><Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.placeholders.customerName') || 'Tên khách hàng'}</Text></div>
                  <Input size="large" placeholder={t('publicCheckout.placeholders.customerName') || 'Nhập tên khách hàng'} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                </Col>
                <Col span={12}>
                  <div style={{ marginBottom: 8 }}><Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.placeholders.customerPhone') || 'Số điện thoại'}</Text></div>
                  <Input size="large" placeholder={t('publicCheckout.placeholders.customerPhone') || 'Nhập số điện thoại'} value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
                </Col>
              </Row>
            </div>
            {/* Phương thức giao nhận */}
            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TruckOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.fulfillment') || 'Phương thức giao nhận'}
              </div>
              <Row gutter={[16, 16]}>
                <Col span={8}>
                  <SelectableCard 
                    active={fulfillmentMethod === 'DELIVERY' && deliveryMethod === 'STANDARD'}
                    icon={<div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><TruckOutlined /></div>}
                    title={t('publicCheckout.fulfillment.delivery') || 'Giao tận nơi'}
                    subtitle={t('publicCheckout.fulfillment.deliveryDesc') || 'Phù hợp đơn cần giao nhanh'}
                    onClick={() => { setFulfillmentMethod('DELIVERY'); setDeliveryMethod('STANDARD'); }}
                  />
                </Col>
                <Col span={8}>
                  <SelectableCard 
                    active={fulfillmentMethod === 'PICKUP'}
                    icon={<div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><ShopOutlined /></div>}
                    title={t('publicCheckout.fulfillment.pickup') || 'Nhận tại chi nhánh'}
                    subtitle={t('publicCheckout.fulfillment.pickupDesc') || 'Tiết kiệm phí và chủ động thời gian'}
                    onClick={() => setFulfillmentMethod('PICKUP')}
                  />
                </Col>
                <Col span={8}>
                  <SelectableCard 
                    active={fulfillmentMethod === 'DELIVERY' && deliveryMethod === 'EXPRESS'}
                    icon={<div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><ThunderboltOutlined /></div>}
                    title={t('publicCheckout.deliveryMethod.express') || 'Giao nhanh'}
                    subtitle={'Ưu tiên xử lý và vận chuyển'}
                    onClick={() => { setFulfillmentMethod('DELIVERY'); setDeliveryMethod('EXPRESS'); }}
                  />
                </Col>
              </Row>
            </div>
              
            {/* Địa chỉ giao hàng */}
            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <EnvironmentOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.shippingAddress') || 'Địa chỉ giao hàng'}
              </div>
              
              {fulfillmentMethod === 'DELIVERY' ? (
                <>
                  <Input 
                    size="large"
                    placeholder={t('publicCheckout.placeholders.shippingAddress') || 'Nhập địa chỉ giao hàng chi tiết (số nhà, tên đường, phường/xã...)'} 
                    value={shippingAddressDetail} 
                    onChange={(e) => setShippingAddressDetail(e.target.value)} 
                    style={{ marginBottom: 16 }}
                  />
                  <Row gutter={16}>
                    <Col span={8}>
                      <FormSelectBox
                        icon={<ShopOutlined />}
                        label="Tỉnh/Thành phố"
                        placeholder="Chọn tỉnh/thành phố"
                        value={province}
                        onChange={setProvince}
                        options={[{ label: 'Hà Nội', value: 'Hà Nội' }, { label: 'Hồ Chí Minh', value: 'Hồ Chí Minh' }, { label: 'Đà Nẵng', value: 'Đà Nẵng' }]}
                      />
                    </Col>
                    <Col span={8}>
                      <FormSelectBox
                        icon={<EnvironmentOutlined />}
                        label="Quận/Huyện"
                        placeholder="Chọn quận/huyện"
                        value={district}
                        onChange={setDistrict}
                        options={[{ label: 'Quận 1', value: 'Quận 1' }, { label: 'Quận 2', value: 'Quận 2' }, { label: 'Quận 3', value: 'Quận 3' }]}
                      />
                    </Col>
                    <Col span={8}>
                      <FormSelectBox
                        icon={<EnvironmentOutlined />}
                        label="Phường/Xã"
                        placeholder="Chọn phường/xã"
                        value={ward}
                        onChange={setWard}
                        options={[{ label: 'Phường 1', value: 'Phường 1' }, { label: 'Phường 2', value: 'Phường 2' }, { label: 'Phường 3', value: 'Phường 3' }]}
                      />
                    </Col>
                  </Row>
                  <div style={{ marginTop: 16, backgroundColor: '#f0f5ff', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#000' }}>
                    <InfoCircleOutlined style={{ color: '#1677ff', fontSize: 16 }} /> 
                    <Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Vui lòng nhập đầy đủ và chính xác địa chỉ để chúng tôi giao hàng nhanh chóng và đúng hẹn.</Text>
                  </div>
                </>
              ) : (
                <Select style={{ width: '100%' }} placeholder={t('publicCheckout.placeholders.pickupBranch')} value={pickupBranchId} onChange={setPickupBranchId}>
                  {pickupBranches.map((branch) => <Option key={branch.id} value={branch.id}>{branch.name}</Option>)}
                </Select>
              )}
            </div>
            {/* Phương thức thanh toán */}
            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <WalletOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.paymentMethod') || 'Phương thức thanh toán'}
              </div>
              <Row gutter={[16, 16]}>
                {[
                  { value: 'COD', label: t('publicCheckout.payment.cod') || 'COD\nThanh toán khi nhận hàng', icon: <div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><WalletOutlined /></div> },
                  { value: 'VNPAY', label: t('publicCheckout.payment.vnpay') || 'VNPAY\n(sandbox)', icon: <img src="https://vnpay.vn/s1/statics.vnpay.vn/2023/6/0oxhzjmxbksr1686814746087.png" alt="VNPAY" style={{ width: 40, height: 40, objectFit: 'contain' }} /> },
                  { value: 'MOMO', label: t('publicCheckout.payment.momo') || 'MOMO\n(sandbox)', icon: <img src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-MoMo-Square.png" alt="MOMO" style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} /> },
                  { value: 'ZALOPAY', label: t('publicCheckout.payment.zalopay') || 'ZALOPAY\n(sandbox)', icon: <img src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay-Square.png" alt="ZALOPAY" style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} /> },
                ].map((method) => (
                  <Col span={6} key={method.value}>
                    <SelectableCard 
                      active={paymentMethod === method.value}
                      icon={method.icon}
                      title={method.value}
                      subtitle={method.label.split('\n')[1] || ''}
                      onClick={() => setPaymentMethod(method.value)}
                    />
                  </Col>
                ))}
              </Row>
            </div>
            {/* Coupon */}
            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <Row gutter={16} align="middle">
                <Col flex="auto">
                  <Input size="large" prefix={<TagOutlined />} placeholder={t('publicCheckout.placeholders.coupon') || 'Nhập mã coupon'} value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
                </Col>
                <Col>
                  <Button type="primary" size="large" onClick={applyCoupon} style={{ backgroundColor: '#1677ff', color: '#fff', borderColor: '#1677ff', fontWeight: 500 }}>{t('publicCheckout.actions.applyCoupon') || 'Áp dụng'}</Button>
                </Col>
              </Row>
            </div>

          </Space>
        </Col>

        <Col xs={24} lg={8}>
          <Card title={<Space style={{ color: '#000', fontWeight: 'bold' }}><FileTextOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.summary.title') || 'Tóm tắt đơn hàng'}</Space>} bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)', position: 'sticky', top: 24 }}>
            <div style={{ maxHeight: 300, overflowY: 'auto', marginBottom: 16 }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                {items.map((item) => (
                  <Row key={item.id} justify="space-between" align="middle" style={{ marginBottom: 8 }}>
                    <Col span={16}>
                      <Space>
                        <div style={{ width: 40, height: 40, borderRadius: 4, overflow: 'hidden', flexShrink: 0 }}>
                          <ProductImage src={getProductImageUrl(item.product) || undefined} alt={item.productName || item.product?.name} className="w-full h-full" />
                        </div>
                        <Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>{item.productName || item.product?.name || item.productId} x {item.quantity}</Text>
                      </Space>
                    </Col>
                    <Col span={8} style={{ textAlign: 'right' }}>
                      <Text strong style={{ fontSize: 13, color: '#000' }}>{formatCurrencyVnd(item.lineTotal ?? item.quantity * item.unitPrice)}</Text>
                    </Col>
                  </Row>
                ))}
              </Space>
            </div>
            
            <Divider style={{ margin: '12px 0' }} />
            
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.summary.total') || 'Tạm tính'}</Text>
              <Text strong style={{ color: '#000' }}>{formatCurrencyVnd(total)}</Text>
            </Row>
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.summary.shipping') || 'Phí vận chuyển'}</Text>
              <Text strong style={{ color: '#000' }}>0 đ</Text>
            </Row>
            <Row justify="space-between" style={{ marginBottom: 16 }}>
              <Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.summary.discount') || 'Giảm giá'}</Text>
              <Text strong style={{ color: '#000' }}>{discountAmount > 0 ? `-${formatCurrencyVnd(discountAmount)}` : '0 đ'}</Text>
            </Row>
            
            <Divider style={{ margin: '12px 0' }} />
            
            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
              <Text strong style={{ color: '#1677ff', fontSize: 16 }}>{t('publicCheckout.summary.pay') || 'Tổng thanh toán'}</Text>
              <Text strong style={{ color: '#1677ff', fontSize: 20 }}>{formatCurrencyVnd(finalTotal)}</Text>
            </Row>
            
            <div style={{ backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginBottom: 16 }}>
              <Row style={{ marginBottom: 4 }}>
                <Col span={8}><Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Nhận hàng:</Text></Col>
                <Col span={16} style={{ textAlign: 'right' }}><Text strong style={{ fontSize: 13, color: '#000' }}>{fulfillmentMethod === 'DELIVERY' ? 'Giao tận nơi' : 'Nhận tại chi nhánh'}</Text></Col>
              </Row>
              <Row>
                <Col span={8}><Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Thanh toán:</Text></Col>
                <Col span={16} style={{ textAlign: 'right' }}><Text strong style={{ fontSize: 13, color: '#000' }}>{paymentMethod}</Text></Col>
              </Row>
            </div>
            
            <Button htmlType="button" type="primary" size="large" block onClick={submitCheckout} loading={submitting} disabled={missingPrescription || submitting} style={{ backgroundColor: '#1677ff', color: '#fff', fontWeight: 600, height: 48, fontSize: 16, borderRadius: 8 }}>
              <ShopOutlined /> {submitting ? 'Đang xử lý đơn hàng...' : (t('publicCheckout.actions.placeOrder') || `Đặt hàng - ${formatCurrencyVnd(finalTotal)}`)}
            </Button>
            
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <CheckCircleFilled style={{ marginRight: 4 }} />
                Bằng cách đặt hàng, bạn đồng ý với <a href="#">chính sách mua hàng</a> của nhà thuốc.
              </Text>
            </div>

            {requiresPrescription && (
              <div style={{ marginTop: 16, backgroundColor: '#fffbe6', border: '1px solid #ffe58f', padding: 12, borderRadius: 8 }}>
                <Text type="warning" style={{ fontSize: 12 }}>{t('publicCheckout.prescription.warning')}</Text>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Upload Prescription */}
      {requiresPrescription && (
        <Card title={<Space><FileTextOutlined /> Toa thuốc của bạn</Space>} style={{ marginTop: 24, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Text type="secondary">{t('publicCheckout.prescription.uploadHint')}</Text>
            <Input type="file" accept="image/*" multiple onChange={(e) => { if (e.target.files?.length) setPrescriptionDraft(prescriptionService.addDraftFiles(e.target.files)); }} />
            {prescriptionDraft.length > 0 && (
              <div style={{ marginTop: 16 }}>
                {prescriptionDraft.map((item) => (
                  <Row key={item.id} justify="space-between" style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                    <Col>{item.name}</Col>
                    <Col><Button type="link" danger onClick={() => setPrescriptionDraft(prescriptionService.removeDraftFile(item.id))}>{t('actions.delete')}</Button></Col>
                  </Row>
                ))}
              </div>
            )}
          </Space>
        </Card>
      )}
    </div>
  );
};

export default CheckoutPage;


