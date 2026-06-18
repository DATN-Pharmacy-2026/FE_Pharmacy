import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Input, Select, Button, Typography, Space, Divider, message, Checkbox, Modal } from 'antd';
import {
  UserOutlined,
  EnvironmentOutlined,
  ShopOutlined,
  ThunderboltOutlined,
  CheckCircleFilled,
  TruckOutlined,
  TagOutlined,
  InfoCircleOutlined,
  FileTextOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { EmptyState, ErrorState, LoadingState } from '@components/common';
import { cartApi, checkoutApi, couponApi, normalizeCheckoutResponse, orderApi } from '@services/commerce/commerce.api';
import type { Cart, Coupon, NormalizedCheckoutSuccess } from '@services/commerce/commerce.types';
import { ROUTE_PATHS } from '@routes/route-paths';
import { formatCurrencyVnd } from '@utils/formatters';
import { usePublicSession } from '@stores/public-session.store';
import { useCartState } from '@stores/cart.store';
import { availabilityService } from '@services/public/availability.service';
import { verifyCartStock, type StockIssue } from '@services/public/inventory-ux.service';
import type { Branch } from '@services/operation/operation.types';
import { prescriptionService } from '@services/public/prescription.service';
import { userNotificationService } from '@services/public/user-notification.service';
import { sendOrderSuccessEmail } from '@services/email/email.service';
import { useSeo } from '@hooks/useSeo';
import { useTranslation } from 'react-i18next';
import ProductImage from '@components/public/ProductImage';
import { getProductImageUrl } from '@services/catalog/catalog.utils';
import { useAuth } from '@hooks/useAuth';
import { accountService, type UserAddress } from '@services/public/account.service';
import type { AuthUser } from '@services/auth/auth.types';

const { Title, Text } = Typography;
const { Option } = Select;

const DEFAULT_BRANCH_ID = '11111111-1111-1111-1111-111111111111';
const CHECKOUT_SUCCESS_REDIRECT_DELAY_MS = 400;

type CheckoutProfile = Partial<AuthUser> & {
  fullName?: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  mobile?: string;
  displayName?: string;
  username?: string;
};

const createCheckoutRequestId = () => {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `checkout-${globalThis.crypto.randomUUID()}`;
  }
  return `checkout-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
};

const pickFirstString = (source: Record<string, unknown> | null | undefined, keys: string[]) => {
  if (!source) return '';
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return '';
};

const mapCustomerName = (source: CheckoutProfile | null | undefined) =>
  pickFirstString(source as Record<string, unknown> | undefined, ['fullName', 'name', 'displayName', 'username']);

const mapCustomerPhone = (source: CheckoutProfile | null | undefined) =>
  pickFirstString(source as Record<string, unknown> | undefined, ['phone', 'phoneNumber', 'mobile']);

const mapCustomerEmail = (source: CheckoutProfile | null | undefined) =>
  pickFirstString(source as Record<string, unknown> | undefined, ['email']);

const getDefaultAddress = (addresses: UserAddress[]) =>
  addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;

const isCouponCurrentlyActive = (coupon: Coupon) => {
  const now = Date.now();
  const startsAt = coupon.startsAt ? new Date(coupon.startsAt).getTime() : null;
  const endsAt = coupon.endsAt ? new Date(coupon.endsAt).getTime() : null;
  const status = String(coupon.status ?? '').toUpperCase();
  const statusAllowsUse = !status || status === 'ACTIVE';
  const afterStart = startsAt === null || Number.isNaN(startsAt) || startsAt <= now;
  const beforeEnd = endsAt === null || Number.isNaN(endsAt) || endsAt >= now;
  return statusAllowsUse && afterStart && beforeEnd;
};

const calculateCouponDiscountPreview = (coupon: Coupon, orderAmount: number) => {
  if (!orderAmount || orderAmount <= 0) return 0;

  const minOrderAmount = Number(coupon.minOrderAmount ?? 0);
  if (orderAmount < minOrderAmount) return 0;
  if (!isCouponCurrentlyActive(coupon)) return 0;

  const discountValue = Number(coupon.discountValue ?? 0);
  const maxDiscountAmount = coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount !== undefined
    ? Number(coupon.maxDiscountAmount)
    : undefined;

  let discount = 0;
  if (String(coupon.discountType).toUpperCase() === 'PERCENTAGE') {
    discount = (orderAmount * discountValue) / 100;
  } else {
    discount = discountValue;
  }

  if (maxDiscountAmount !== undefined && !Number.isNaN(maxDiscountAmount)) {
    discount = Math.min(discount, maxDiscountAmount);
  }

  return Math.max(0, Math.min(discount, orderAmount));
};

const getCouponMinOrderAmount = (coupon: Coupon) => Number(coupon.minOrderAmount ?? 0);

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
      transition: 'all 0.2s',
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
  const [customerEmail, setCustomerEmail] = useState('');

  const [shippingAddressDetail, setShippingAddressDetail] = useState('');
  const [province, setProvince] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [ward, setWard] = useState<string | null>(null);

  const [fulfillmentMethod, setFulfillmentMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [deliveryMethod, setDeliveryMethod] = useState<'STANDARD' | 'EXPRESS'>('STANDARD');
  const [pickupBranches, setPickupBranches] = useState<Branch[]>([]);

  const [couponCode, setCouponCode] = useState('');
  const [draftCouponCode, setDraftCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponOptions, setCouponOptions] = useState<Coupon[]>([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [selectedVoucherCode, setSelectedVoucherCode] = useState('');
  const [appliedVoucherCode, setAppliedVoucherCode] = useState('');
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [profileData, setProfileData] = useState<CheckoutProfile | null>(null);
  const [profileAddresses, setProfileAddresses] = useState<UserAddress[]>([]);
  const [savePhoneToAccount, setSavePhoneToAccount] = useState(false);
  const [result, setResult] = useState<{ orderId?: string; orderCode?: string; paymentUrl?: string; status?: string; totalAmount?: number; createdAt?: string } | null>(null);
  const [prescriptionDraft, setPrescriptionDraft] = useState(prescriptionService.getDraft());
  const [stockIssues, setStockIssues] = useState<StockIssue[]>([]);
  const [isCheckingStock, setIsCheckingStock] = useState(false);

  const { selectedRegion, selectedBranchId, pickupBranchId, setPickupBranchId } = usePublicSession();
  const { clearCartState, refreshCart } = useCartState();
  const { user: currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const customerNameTouchedRef = useRef(false);
  const customerPhoneTouchedRef = useRef(false);
  const customerEmailTouchedRef = useRef(false);
  const shippingAddressTouchedRef = useRef(false);
  const provinceTouchedRef = useRef(false);
  const districtTouchedRef = useRef(false);
  const wardTouchedRef = useRef(false);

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
        const activeBranches = branches.filter((branch) => branch.status === 'ACTIVE');
        setPickupBranches(activeBranches);

        const isCurrentActive = activeBranches.some((branch) => branch.id === pickupBranchId);
        if (!pickupBranchId || !isCurrentActive) {
          const defaultActive = activeBranches.find((branch) => branch.id === DEFAULT_BRANCH_ID);
          setPickupBranchId(defaultActive?.id || activeBranches[0]?.id || DEFAULT_BRANCH_ID);
        }
      } catch {
        setPickupBranches([]);
        setPickupBranchId(DEFAULT_BRANCH_ID);
      }
    };

    void run();
  }, [selectedRegion, pickupBranchId, setPickupBranchId]);

  useEffect(() => {
    const storeName = mapCustomerName(currentUser);
    const storePhone = mapCustomerPhone(currentUser);
    const storeEmail = mapCustomerEmail(currentUser);

    if (!customerNameTouchedRef.current && !customerName.trim() && storeName) {
      setCustomerName(storeName);
    }
    if (!customerPhoneTouchedRef.current && !customerPhone.trim() && storePhone) {
      setCustomerPhone(storePhone);
    }
    if (!customerEmailTouchedRef.current && !customerEmail.trim() && storeEmail) {
      setCustomerEmail(storeEmail);
    }
  }, [currentUser, customerEmail, customerName, customerPhone]);

  useEffect(() => {
    if (!isAuthenticated) {
      setProfileData(null);
      setProfileAddresses([]);
      setSavePhoneToAccount(false);
      return;
    }

    let cancelled = false;

    const run = async () => {
      const currentHasName = Boolean(mapCustomerName(currentUser));
      const currentHasPhone = Boolean(mapCustomerPhone(currentUser));
      const shouldLoadProfile = !currentHasName || !currentHasPhone;

      setIsLoadingProfile(true);
      try {
        const [profile, addresses] = await Promise.all([
          shouldLoadProfile ? accountService.getProfile() : Promise.resolve(null),
          accountService.getAddresses().catch(() => []),
        ]);

        if (cancelled) return;
        setProfileData((profile ?? currentUser ?? null) as CheckoutProfile | null);
        setProfileAddresses(Array.isArray(addresses) ? addresses : []);
      } catch {
        if (cancelled) return;
        setProfileData((currentUser ?? null) as CheckoutProfile | null);
        setProfileAddresses([]);
      } finally {
        if (!cancelled) {
          setIsLoadingProfile(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [currentUser, isAuthenticated]);

  useEffect(() => {
    const mergedProfile = (profileData ?? currentUser ?? null) as CheckoutProfile | null;
    const resolvedName = mapCustomerName(mergedProfile);
    const resolvedPhone = mapCustomerPhone(mergedProfile);
    const resolvedEmail = mapCustomerEmail(mergedProfile);
    const defaultAddress = getDefaultAddress(profileAddresses);

    if (!customerNameTouchedRef.current && !customerName.trim() && resolvedName) {
      setCustomerName(resolvedName);
    }
    if (!customerPhoneTouchedRef.current && !customerPhone.trim() && resolvedPhone) {
      setCustomerPhone(resolvedPhone);
    }
    if (!customerEmailTouchedRef.current && !customerEmail.trim() && resolvedEmail) {
      setCustomerEmail(resolvedEmail);
    }

    if (fulfillmentMethod !== 'DELIVERY' || !defaultAddress) {
      return;
    }

    if (!shippingAddressTouchedRef.current && !shippingAddressDetail.trim()) {
      setShippingAddressDetail(defaultAddress.addressLine?.trim() || '');
    }
    if (!provinceTouchedRef.current && !province && defaultAddress.provinceName) {
      setProvince(defaultAddress.provinceName);
    }
    if (!districtTouchedRef.current && !district && defaultAddress.districtName) {
      setDistrict(defaultAddress.districtName);
    }
    if (!wardTouchedRef.current && !ward && defaultAddress.wardName) {
      setWard(defaultAddress.wardName);
    }
  }, [
    currentUser,
    customerEmail,
    customerName,
    customerPhone,
    district,
    fulfillmentMethod,
    profileAddresses,
    profileData,
    province,
    shippingAddressDetail,
    ward,
  ]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        setLoadingCoupons(true);
        const res = await couponApi.list({ page: 1, limit: 50 });
        if (cancelled) return;
        setCouponOptions(res.items ?? []);
      } catch {
        if (cancelled) return;
        setCouponOptions([]);
      } finally {
        if (!cancelled) {
          setLoadingCoupons(false);
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, []);

  const total = useMemo(() => {
    if (!cart?.items?.length) return 0;
    return cart.items.reduce((sum, item) => sum + (item.lineTotal ?? item.unitPrice * item.quantity), 0);
  }, [cart]);

  const finalTotal = Math.max(0, total - discountAmount);
  const normalizedCustomerPhone = customerPhone.trim();
  const mergedProfile = (profileData ?? currentUser ?? null) as CheckoutProfile | null;
  const missingPhoneInProfile = isAuthenticated && !mapCustomerPhone(mergedProfile);
  const shouldPromptPhoneSave = missingPhoneInProfile && normalizedCustomerPhone.length > 0;
  const defaultAddress = getDefaultAddress(profileAddresses);
  const normalizedDraftCouponCode = draftCouponCode.trim().toUpperCase();
  const couponCards = couponOptions
    .map((coupon) => ({
      coupon,
      discountPreview: calculateCouponDiscountPreview(coupon, total),
      eligible: calculateCouponDiscountPreview(coupon, total) > 0,
    }))
    .sort((left, right) => {
      if (right.discountPreview !== left.discountPreview) {
        return right.discountPreview - left.discountPreview;
      }
      return getCouponMinOrderAmount(left.coupon) - getCouponMinOrderAmount(right.coupon);
    });
  const bestVoucher = couponCards.find((item) => item.eligible) ?? null;

  const requiresPrescription = (cart?.items ?? []).some((item) => Boolean(item.product?.requiresPrescription));
  const missingPrescription = requiresPrescription && prescriptionDraft.length === 0;
  const stockValidationBranchId = fulfillmentMethod === 'PICKUP'
    ? (pickupBranchId || DEFAULT_BRANCH_ID)
    : (selectedBranchId || DEFAULT_BRANCH_ID);

  useEffect(() => {
    const items = cart?.items ?? [];
    if (items.length === 0) {
      setStockIssues([]);
      setIsCheckingStock(false);
      return;
    }

    let active = true;
    const run = async () => {
      try {
        setIsCheckingStock(true);
        const issues = await verifyCartStock(stockValidationBranchId, items);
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
  }, [cart, stockValidationBranchId]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      message.warning(t('publicCheckout.messages.enterCoupon'));
      return;
    }
    try {
      const res = await couponApi.validate(couponCode.trim(), total);
      setDiscountAmount(Number(res?.discountAmount || 0));
      if (res?.valid) {
        const normalizedCode = couponCode.trim().toUpperCase();
        setCouponCode(normalizedCode);
        setDraftCouponCode(normalizedCode);
        setSelectedVoucherCode(normalizedCode);
        setAppliedVoucherCode(normalizedCode);
        message.success(t('publicCheckout.messages.couponApplied'));
      } else {
        setAppliedVoucherCode('');
        message.warning(res?.message || t('publicCheckout.messages.invalidCoupon'));
      }
    } catch {
      setDiscountAmount(0);
      message.error(t('publicCheckout.messages.couponUnsupported'));
    }
  };

  const syncVoucherSelectionFromCurrentState = () => {
    const currentCode = (couponCode || appliedVoucherCode || selectedVoucherCode).trim().toUpperCase();
    setDraftCouponCode(currentCode);
    setSelectedVoucherCode(currentCode || bestVoucher?.coupon.code || '');
  };

  const openVoucherSelector = () => {
    syncVoucherSelectionFromCurrentState();
    setVoucherModalOpen(true);
  };

  const applySelectedVoucher = async () => {
    const nextCode = (selectedVoucherCode || draftCouponCode).trim().toUpperCase();
    if (!nextCode) {
      setCouponCode('');
      setAppliedVoucherCode('');
      setDiscountAmount(0);
      setVoucherModalOpen(false);
      return;
    }

    try {
      const res = await couponApi.validate(nextCode, total);
      if (!res?.valid) {
        message.warning(res?.message || t('publicCheckout.messages.invalidCoupon'));
        return;
      }

      setCouponCode(nextCode);
      setDraftCouponCode(nextCode);
      setSelectedVoucherCode(nextCode);
      setAppliedVoucherCode(nextCode);
      setDiscountAmount(Number(res?.discountAmount || 0));
      setVoucherModalOpen(false);
      message.success(t('publicCheckout.messages.couponApplied'));
    } catch {
      message.error(t('publicCheckout.messages.couponUnsupported'));
    }
  };

  const clearSelectedVoucher = () => {
    setCouponCode('');
    setDraftCouponCode('');
    setSelectedVoucherCode('');
    setAppliedVoucherCode('');
    setDiscountAmount(0);
    setVoucherModalOpen(false);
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
          if (savePhoneToAccount && normalizedPhone) {
            await accountService.saveProfile({
              fullName: mapCustomerName(mergedProfile) || normalizedName || undefined,
              phone: normalizedPhone,
            });
          }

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
      const latestStockIssues = await verifyCartStock(stockValidationBranchId, cart.items ?? []);
      setStockIssues(latestStockIssues);
      if (latestStockIssues.length > 0) {
        message.error('Một số sản phẩm không đủ tồn kho. Vui lòng kiểm tra lại số lượng trước khi đặt hàng.');
        return;
      }

      const payloadBranchId = stockValidationBranchId;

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
      <Title level={2} style={{ marginBottom: 32 }}>{t('publicCheckout.title') || 'Thanh toan'}</Title>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.customerInfo') || 'Thong tin khach hang'}
              </div>
              <Row gutter={24}>
                <Col span={12}>
                  <div style={{ marginBottom: 8 }}><Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.placeholders.customerName') || 'Ten khach hang'}</Text></div>
                  <Input
                    size="large"
                    placeholder={t('publicCheckout.placeholders.customerName') || 'Nhap ten khach hang'}
                    value={customerName}
                    onChange={(e) => {
                      customerNameTouchedRef.current = true;
                      setCustomerName(e.target.value);
                    }}
                  />
                </Col>
                <Col span={12}>
                  <div style={{ marginBottom: 8 }}><Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.placeholders.customerPhone') || 'So dien thoai'}</Text></div>
                  <Input
                    size="large"
                    placeholder={t('publicCheckout.placeholders.customerPhone') || 'Nhap so dien thoai'}
                    value={customerPhone}
                    onChange={(e) => {
                      customerPhoneTouchedRef.current = true;
                      setCustomerPhone(e.target.value);
                    }}
                  />
                  {missingPhoneInProfile && (
                    <div style={{ marginTop: 8 }}>
                      <Text type="warning" style={{ fontSize: 12 }}>
                        Tai khoan cua ban chua co so dien thoai. Vui long nhap so dien thoai de nha thuoc lien he khi can.
                      </Text>
                    </div>
                  )}
                  {shouldPromptPhoneSave && (
                    <div style={{ marginTop: 8 }}>
                      <Checkbox checked={savePhoneToAccount} onChange={(e) => setSavePhoneToAccount(e.target.checked)}>
                        Luu so dien thoai nay vao tai khoan cho lan sau
                      </Checkbox>
                    </div>
                  )}
                  {isLoadingProfile && (
                    <div style={{ marginTop: 8 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>Dang tai thong tin tai khoan...</Text>
                    </div>
                  )}
                </Col>
              </Row>
            </div>

            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TruckOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.fulfillment') || 'Phuong thuc giao nhan'}
              </div>
              <Row gutter={[16, 16]}>
                <Col span={8}>
                  <SelectableCard
                    active={fulfillmentMethod === 'DELIVERY' && deliveryMethod === 'STANDARD'}
                    icon={<div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><TruckOutlined /></div>}
                    title={t('publicCheckout.fulfillment.delivery') || 'Giao tan noi'}
                    subtitle={t('publicCheckout.fulfillment.deliveryDesc') || 'Phu hop don can giao nhanh'}
                    onClick={() => { setFulfillmentMethod('DELIVERY'); setDeliveryMethod('STANDARD'); }}
                  />
                </Col>
                <Col span={8}>
                  <SelectableCard
                    active={fulfillmentMethod === 'PICKUP'}
                    icon={<div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><ShopOutlined /></div>}
                    title={t('publicCheckout.fulfillment.pickup') || 'Nhan tai chi nhanh'}
                    subtitle={t('publicCheckout.fulfillment.pickupDesc') || 'Tiet kiem phi va chu dong thoi gian'}
                    onClick={() => setFulfillmentMethod('PICKUP')}
                  />
                </Col>
                <Col span={8}>
                  <SelectableCard
                    active={fulfillmentMethod === 'DELIVERY' && deliveryMethod === 'EXPRESS'}
                    icon={<div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><ThunderboltOutlined /></div>}
                    title={t('publicCheckout.deliveryMethod.express') || 'Giao nhanh'}
                    subtitle="Uu tien xu ly va van chuyen"
                    onClick={() => { setFulfillmentMethod('DELIVERY'); setDeliveryMethod('EXPRESS'); }}
                  />
                </Col>
              </Row>
            </div>

            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <EnvironmentOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.shippingAddress') || 'Dia chi giao hang'}
              </div>

              {fulfillmentMethod === 'DELIVERY' ? (
                <>
                  <Input
                    size="large"
                    placeholder={t('publicCheckout.placeholders.shippingAddress') || 'Nhap dia chi giao hang chi tiet (so nha, ten duong, phuong xa...)'}
                    value={shippingAddressDetail}
                    onChange={(e) => {
                      shippingAddressTouchedRef.current = true;
                      setShippingAddressDetail(e.target.value);
                    }}
                    style={{ marginBottom: 16 }}
                  />
                  <Row gutter={16}>
                    <Col span={8}>
                      <FormSelectBox
                        icon={<ShopOutlined />}
                        label="Tinh/Thanh pho"
                        placeholder="Chon tinh/thanh pho"
                        value={province}
                        onChange={(value: string) => {
                          provinceTouchedRef.current = true;
                          setProvince(value);
                        }}
                        options={[{ label: 'Ha Noi', value: 'Ha Noi' }, { label: 'Ho Chi Minh', value: 'Ho Chi Minh' }, { label: 'Da Nang', value: 'Da Nang' }]}
                      />
                    </Col>
                    <Col span={8}>
                      <FormSelectBox
                        icon={<EnvironmentOutlined />}
                        label="Quan/Huyen"
                        placeholder="Chon quan/huyen"
                        value={district}
                        onChange={(value: string) => {
                          districtTouchedRef.current = true;
                          setDistrict(value);
                        }}
                        options={[{ label: 'Quan 1', value: 'Quan 1' }, { label: 'Quan 2', value: 'Quan 2' }, { label: 'Quan 3', value: 'Quan 3' }]}
                      />
                    </Col>
                    <Col span={8}>
                      <FormSelectBox
                        icon={<EnvironmentOutlined />}
                        label="Phuong/Xa"
                        placeholder="Chon phuong/xa"
                        value={ward}
                        onChange={(value: string) => {
                          wardTouchedRef.current = true;
                          setWard(value);
                        }}
                        options={[{ label: 'Phuong 1', value: 'Phuong 1' }, { label: 'Phuong 2', value: 'Phuong 2' }, { label: 'Phuong 3', value: 'Phuong 3' }]}
                      />
                    </Col>
                  </Row>
                  {defaultAddress && (
                    <div style={{ marginTop: 12 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        Dia chi giao hang da duoc dien tu so dia chi mac dinh cua ban. Ban co the chinh sua neu can.
                      </Text>
                    </div>
                  )}
                  <div style={{ marginTop: 16, backgroundColor: '#f0f5ff', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#000' }}>
                    <InfoCircleOutlined style={{ color: '#1677ff', fontSize: 16 }} />
                    <Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Vui long nhap day du va chinh xac dia chi de chung toi giao hang nhanh chong va dung hen.</Text>
                  </div>
                </>
              ) : (
                <>
                  <Select style={{ width: '100%' }} placeholder={t('publicCheckout.placeholders.pickupBranch')} value={pickupBranchId} onChange={setPickupBranchId}>
                    {pickupBranches.map((branch) => <Option key={branch.id} value={branch.id}>{branch.name}</Option>)}
                  </Select>
                  <div style={{ marginTop: 12, backgroundColor: '#f0f5ff', padding: '12px 16px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#000' }}>
                    <InfoCircleOutlined style={{ color: '#1677ff', fontSize: 16 }} />
                    <Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Nha thuoc se lien he theo so dien thoai nay khi don san sang nhan.</Text>
                  </div>
                </>
              )}
            </div>

            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', color: '#000', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <WalletOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.sections.paymentMethod') || 'Phuong thuc thanh toan'}
              </div>
              <Row gutter={[16, 16]}>
                {[
                  { value: 'COD', label: t('publicCheckout.payment.cod') || 'COD\nThanh toan khi nhan hang', icon: <div style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1677ff', fontSize: 24 }}><WalletOutlined /></div> },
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

            <div style={{ border: '1px solid #e8e8e8', borderRadius: 12, padding: 24, backgroundColor: '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                <div>
                  <Text style={{ color: '#000', fontWeight: 'bold', display: 'block' }}>Chon voucher</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {appliedVoucherCode
                      ? `Da ap dung ${appliedVoucherCode} - giam ${formatCurrencyVnd(discountAmount)}`
                      : 'Mo danh sach voucher de chon uu dai phu hop nhat cho don hang'}
                  </Text>
                </div>
                <Button size="large" onClick={openVoucherSelector} style={{ borderRadius: 10, fontWeight: 600 }}>
                  {appliedVoucherCode ? 'Doi voucher' : 'Chon voucher'}
                </Button>
              </div>
              <Row gutter={12} align="middle">
                <Col flex="auto">
                  <Input
                    size="large"
                    prefix={<TagOutlined />}
                    placeholder={t('publicCheckout.placeholders.coupon') || 'Nhap ma coupon'}
                    value={couponCode}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCouponCode(value);
                      setDraftCouponCode(value);
                      setSelectedVoucherCode(value.trim().toUpperCase());
                    }}
                  />
                </Col>
                <Col>
                  <Button type="primary" size="large" onClick={applyCoupon} style={{ backgroundColor: '#1677ff', color: '#fff', borderColor: '#1677ff', fontWeight: 500 }}>
                    {t('publicCheckout.actions.applyCoupon') || 'Ap dung'}
                  </Button>
                </Col>
              </Row>
            </div>
          </Space>
        </Col>

        <Col xs={24} lg={8}>
          <Card title={<Space style={{ color: '#000', fontWeight: 'bold' }}><FileTextOutlined style={{ color: '#1677ff', fontSize: 18 }} /> {t('publicCheckout.summary.title') || 'Tom tat don hang'}</Space>} bordered={false} style={{ boxShadow: '0 1px 2px rgba(0,0,0,0.05)', position: 'sticky', top: 24 }}>
            {stockIssues.length > 0 && (
              <div style={{ marginBottom: 16, border: '1px solid #fecaca', backgroundColor: '#fef2f2', borderRadius: 12, padding: 12 }}>
                <Text strong style={{ color: '#b91c1c', display: 'block', marginBottom: 8 }}>
                  Một số sản phẩm đang thiếu tồn kho
                </Text>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {stockIssues.map((issue) => (
                    <Text key={`${issue.productId}-${issue.itemId || 'checkout'}`} style={{ color: '#b91c1c', fontSize: 13 }}>
                      {issue.productName}: yêu cầu {issue.requestedQty}, còn {issue.availableQty}
                    </Text>
                  ))}
                </div>
              </div>
            )}
            {isCheckingStock && (
              <div style={{ marginBottom: 16, border: '1px solid #bfdbfe', backgroundColor: '#eff6ff', borderRadius: 12, padding: 12 }}>
                <Text style={{ color: '#1d4ed8', fontSize: 13 }}>Đang kiểm tra tồn kho trước khi đặt hàng...</Text>
              </div>
            )}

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
              <Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.summary.total') || 'Tam tinh'}</Text>
              <Text strong style={{ color: '#000' }}>{formatCurrencyVnd(total)}</Text>
            </Row>
            <Row justify="space-between" style={{ marginBottom: 8 }}>
              <Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.summary.shipping') || 'Phi van chuyen'}</Text>
              <Text strong style={{ color: '#000' }}>0 d</Text>
            </Row>
            <Row justify="space-between" style={{ marginBottom: 16 }}>
              <Text style={{ color: '#000', fontWeight: 'bold' }}>{t('publicCheckout.summary.discount') || 'Giam gia'}</Text>
              <Text strong style={{ color: '#000' }}>{discountAmount > 0 ? `-${formatCurrencyVnd(discountAmount)}` : '0 d'}</Text>
            </Row>

            <Divider style={{ margin: '12px 0' }} />

            <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
              <Text strong style={{ color: '#1677ff', fontSize: 16 }}>{t('publicCheckout.summary.pay') || 'Tong thanh toan'}</Text>
              <Text strong style={{ color: '#1677ff', fontSize: 20 }}>{formatCurrencyVnd(finalTotal)}</Text>
            </Row>

            <div style={{ backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, marginBottom: 16 }}>
              <Row style={{ marginBottom: 4 }}>
                <Col span={8}><Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Nhan hang:</Text></Col>
                <Col span={16} style={{ textAlign: 'right' }}><Text strong style={{ fontSize: 13, color: '#000' }}>{fulfillmentMethod === 'DELIVERY' ? 'Giao tan noi' : 'Nhan tai chi nhanh'}</Text></Col>
              </Row>
              <Row>
                <Col span={8}><Text style={{ fontSize: 13, color: '#000', fontWeight: 'bold' }}>Thanh toan:</Text></Col>
                <Col span={16} style={{ textAlign: 'right' }}><Text strong style={{ fontSize: 13, color: '#000' }}>{paymentMethod}</Text></Col>
              </Row>
            </div>

            <Button htmlType="button" type="primary" size="large" block onClick={submitCheckout} loading={submitting} disabled={missingPrescription || submitting || !normalizedCustomerPhone || stockIssues.length > 0 || isCheckingStock} style={{ backgroundColor: '#1677ff', color: '#fff', fontWeight: 600, height: 48, fontSize: 16, borderRadius: 8 }}>
              <ShopOutlined /> {submitting ? 'Dang xu ly don hang...' : (t('publicCheckout.actions.placeOrder') || `Dat hang - ${formatCurrencyVnd(finalTotal)}`)}
            </Button>

            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <CheckCircleFilled style={{ marginRight: 4 }} />
                Bang cach dat hang, ban dong y voi <a href="#">chinh sach mua hang</a> cua nha thuoc.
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

      {requiresPrescription && (
        <Card title={<Space><FileTextOutlined /> Toa thuoc cua ban</Space>} style={{ marginTop: 24, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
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

      <Modal
        title="Chon voucher"
        open={voucherModalOpen}
        onCancel={() => setVoucherModalOpen(false)}
        footer={null}
        width={720}
        centered
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Row gutter={12}>
            <Col flex="auto">
              <Input
                size="large"
                placeholder="Nhap ma voucher"
                value={draftCouponCode}
                onChange={(e) => {
                  const value = e.target.value.toUpperCase();
                  setDraftCouponCode(value);
                  setSelectedVoucherCode(value.trim());
                }}
              />
            </Col>
            <Col>
              <Button type="primary" size="large" onClick={applySelectedVoucher} style={{ backgroundColor: '#1677ff', borderColor: '#1677ff' }}>
                Ap dung
              </Button>
            </Col>
          </Row>

          {bestVoucher && (
            <div style={{ border: '1px solid #dbeafe', backgroundColor: '#f8fbff', borderRadius: 14, padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
                <div>
                  <Text style={{ color: '#1677ff', fontWeight: 700, display: 'block', marginBottom: 6 }}>Lua chon tot nhat</Text>
                  <Text style={{ color: '#000', fontWeight: 700, fontSize: 18, display: 'block' }}>{bestVoucher.coupon.code}</Text>
                  <Text style={{ color: '#000' }}>
                    {bestVoucher.coupon.name || 'Voucher uu dai'} - tiet kiem {formatCurrencyVnd(bestVoucher.discountPreview)}
                  </Text>
                </div>
                <Button
                  type="primary"
                  onClick={() => {
                    setSelectedVoucherCode(bestVoucher.coupon.code);
                    setDraftCouponCode(bestVoucher.coupon.code);
                  }}
                  style={{ backgroundColor: '#1677ff', borderColor: '#1677ff' }}
                >
                  Chon nhanh
                </Button>
              </div>
            </div>
          )}

          <div>
            <Text style={{ fontSize: 18, fontWeight: 700, color: '#000' }}>Ma giam gia</Text>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
            {loadingCoupons ? (
              <Text type="secondary">Dang tai danh sach voucher...</Text>
            ) : couponCards.length === 0 ? (
              <Text type="secondary">Chua co voucher kha dung.</Text>
            ) : (
              couponCards.map(({ coupon, discountPreview, eligible }) => {
                const isSelected = selectedVoucherCode === coupon.code;
                const minOrderAmount = getCouponMinOrderAmount(coupon);
                const progress = total > 0 && minOrderAmount > 0 ? Math.min((total / minOrderAmount) * 100, 100) : eligible ? 100 : 0;

                return (
                  <button
                    key={coupon.id}
                    type="button"
                    onClick={() => {
                      setSelectedVoucherCode(coupon.code);
                      setDraftCouponCode(coupon.code);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      border: isSelected ? '1px solid #1677ff' : '1px solid #e5e7eb',
                      backgroundColor: isSelected ? '#f8fbff' : '#fff',
                      borderRadius: 16,
                      padding: 0,
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr 64px', minHeight: 140 }}>
                      <div style={{ background: 'linear-gradient(180deg, #ff7a45 0%, #ff4d4f 100%)', color: '#fff', padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                        <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 8 }}>PHARMPLUS</div>
                        <div style={{ fontSize: 28, fontWeight: 800 }}>
                          {String(coupon.discountType).toUpperCase() === 'PERCENTAGE'
                            ? `${Number(coupon.discountValue ?? 0)}%`
                            : `${Math.round(Number(coupon.discountValue ?? 0) / 1000)}K`}
                        </div>
                        <div style={{ fontSize: 13, opacity: 0.95, marginTop: 6 }}>Voucher uu dai</div>
                      </div>

                      <div style={{ padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <Text style={{ color: '#000', fontWeight: 700, fontSize: 22 }}>{coupon.name || coupon.code}</Text>
                          {bestVoucher?.coupon.code === coupon.code && (
                            <span style={{ backgroundColor: '#ffefe8', color: '#ff4d4f', borderRadius: 999, padding: '4px 10px', fontSize: 12, fontWeight: 700 }}>
                              Lua chon tot nhat
                            </span>
                          )}
                        </div>
                        <Text style={{ color: '#000' }}>
                          Don toi thieu {formatCurrencyVnd(minOrderAmount)}
                          {discountPreview > 0 ? ` - giam du kien ${formatCurrencyVnd(discountPreview)}` : ''}
                        </Text>
                        <div style={{ width: '100%', height: 6, backgroundColor: '#e5e7eb', borderRadius: 999, overflow: 'hidden' }}>
                          <div style={{ width: `${progress}%`, height: '100%', background: eligible ? 'linear-gradient(90deg, #ef4444 0%, #f59e0b 100%)' : '#94a3b8' }} />
                        </div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {eligible
                            ? `Het han ${coupon.endsAt ? new Date(coupon.endsAt).toLocaleDateString('vi-VN') : 'khong xac dinh'}`
                            : `Can them ${formatCurrencyVnd(Math.max(minOrderAmount - total, 0))} de dung voucher`}
                        </Text>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            border: isSelected ? '8px solid #ff4d4f' : '2px solid #9ca3af',
                            backgroundColor: isSelected ? '#fff' : 'transparent',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <Text style={{ color: '#000', fontWeight: 700, display: 'block' }}>
                {selectedVoucherCode ? `Da chon ${selectedVoucherCode}` : 'Chua chon voucher'}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {selectedVoucherCode ? `Uoc tinh giam ${formatCurrencyVnd(calculateCouponDiscountPreview(couponCards.find((item) => item.coupon.code === selectedVoucherCode)?.coupon ?? { id: '', code: '' }, total))}` : 'Ban co the tiep tuc khong dung voucher'}
              </Text>
            </div>
            <Space>
              <Button size="large" onClick={clearSelectedVoucher}>Bo chon</Button>
              <Button type="primary" size="large" onClick={applySelectedVoucher} style={{ backgroundColor: '#ff4d4f', borderColor: '#ff4d4f', minWidth: 140 }}>
                Dong y
              </Button>
            </Space>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CheckoutPage;
