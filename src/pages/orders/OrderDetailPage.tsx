import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AppButton,
  AppCard,
  AppPageHeader,
  AppSelect,
  AppTable,
  ErrorState,
  LoadingState,
  StatusBadge,
  type AppTableColumn,
} from '@components/common';
import { cartApi, orderApi, paymentApi, type MockPaymentScenario } from '@services/commerce/commerce.api';
import type { Cart, Order, OrderItem } from '@services/commerce/commerce.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';
import { prescriptionService } from '@services/public/prescription.service';
import { useCartState } from '@stores/cart.store';
import AccountNav from '@components/public/AccountNav';
import { ROUTE_PATHS } from '@routes/route-paths';
import { useTranslation } from 'react-i18next';

const OrderDetailPage: React.FC = () => {
  const { t } = useTranslation(['public', 'common']);
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isPublicOrders = location.pathname.startsWith('/my-orders');
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [mockFeedback, setMockFeedback] = useState('');
  const [mockSubmitting, setMockSubmitting] = useState(false);
  const mockT = (key: string) => t(`public:publicAccount.orderDetail.mockPayment.${key}`);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedOrderStatus, setSelectedOrderStatus] = useState('');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('');
  const { setCartFromResponse } = useCartState();

  const load = async (showLoading = true) => {
    try {
      if (showLoading) setIsLoading(true);
      const data = await orderApi.detail(id);
      setOrder({
        ...data,
        prescriptionReviewStatus:
          data.prescriptionReviewStatus || prescriptionService.getOrderReviewStatus(data.id),
      });
      setSelectedOrderStatus(data.status || 'PENDING');
      setSelectedPaymentStatus(data.paymentStatus || 'PENDING');
      setError(null);
    } catch {
      setError(t('public:publicAccount.orderDetail.messages.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setMockFeedback('');
    void load();
  }, [id]);

  if (isLoading) return <LoadingState />;
  if (error || !order) {
    return (
      <ErrorState
        title={t('public:publicAccount.orderDetail.errorTitle')}
        message={error || t('public:publicAccount.orderDetail.messages.notFound')}
        retry={() => load()}
      />
    );
  }

  const columns: AppTableColumn<OrderItem>[] = [
    {
      header: t('public:publicAccount.orderDetail.fields.product'),
      headerClassName: 'min-w-[220px]',
      cell: (item) => item.productName || item.productId,
    },
    { header: 'SKU', headerClassName: 'min-w-[120px]', cell: (item) => item.sku || '-' },
    {
      header: t('public:publicAccount.orderDetail.fields.quantity'),
      headerClassName: 'w-24 text-center',
      cellClassName: 'text-center',
      cell: (item) => item.quantity,
    },
    {
      header: t('public:publicAccount.orderDetail.fields.unitPrice'),
      headerClassName: 'min-w-[140px] text-right',
      cellClassName: 'text-right',
      cell: (item) => formatCurrencyVnd(item.unitPrice),
    },
    {
      header: t('public:publicAccount.orderDetail.fields.lineTotal'),
      headerClassName: 'min-w-[140px] text-right',
      cellClassName: 'text-right',
      cell: (item) => formatCurrencyVnd(item.lineTotal ?? item.unitPrice * item.quantity),
    },
  ];

  const upperStatus = (order.status || '').toUpperCase();
  const showMockPayment =
    isPublicOrders &&
    import.meta.env.VITE_MOCK_PAYMENT_ENABLED === 'true' &&
    order.paymentMethod === 'MOCK_DEMO';
  const canMockPay =
    showMockPayment &&
    order.status === 'PENDING' &&
    order.fulfillmentStatus === 'UNFULFILLED' &&
    order.paymentStatus === 'PENDING';

  const runMockPayment = async (scenario: MockPaymentScenario) => {
    setMockSubmitting(true);
    setMockFeedback('');
    try {
      const result = await paymentApi.mockAttempt(order.id, scenario);
      if (result.outcome === 'DECLINED') setMockFeedback(mockT('declined'));
    } catch {
      setMockFeedback(mockT('unconfirmed'));
    } finally {
      await load(false);
      setMockSubmitting(false);
    }
  };

  const canCancelByAdmin = ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(upperStatus);
  const getNextStatus = (status?: string): string | null => {
    const current = (status || '').toUpperCase();
    if (current === 'PENDING') return 'CONFIRMED';
    if (current === 'CONFIRMED') return 'PROCESSING';
    if (current === 'PROCESSING') return 'COMPLETED';
    return null;
  };
  const nextStatus = getNextStatus(order.status);

  const statusBadgeMapping = {
    pending: { label: t('public:publicAccount.ordersPage.statusLabels.PENDING'), variant: 'warning' as const },
    confirmed: { label: t('public:publicAccount.ordersPage.statusLabels.CONFIRMED'), variant: 'info' as const },
    processing: { label: t('public:publicAccount.ordersPage.statusLabels.PROCESSING'), variant: 'info' as const },
    completed: { label: t('public:publicAccount.ordersPage.statusLabels.COMPLETED'), variant: 'success' as const },
    paid: { label: t('public:publicAccount.ordersPage.paymentLabels.PAID'), variant: 'success' as const },
    failed: { label: t('public:publicAccount.ordersPage.paymentLabels.FAILED'), variant: 'destructive' as const },
    canceled: { label: t('public:publicAccount.ordersPage.statusLabels.CANCELED'), variant: 'secondary' as const },
    cancelled: { label: t('public:publicAccount.ordersPage.statusLabels.CANCELED'), variant: 'secondary' as const },
  };

  const paymentMethodLabel = (value?: string | null) => {
    const method = (value || '').toUpperCase();
    if (!method) return '-';
    return t(`public:publicAccount.orderDetail.paymentMethods.${method}`, {
      defaultValue: getStatusLabel(value),
    });
  };

  const infoFields = [
    { label: 'Mã đơn hàng', value: order.code || '-' },
    { label: 'Tên khách hàng', value: order.customerName || '-' },
    { label: 'Email', value: order.customerEmail || '-' },
    { label: 'Số điện thoại', value: order.customerPhone || '-' },
    { label: 'Địa chỉ nhận hàng', value: order.shippingAddress || '-' },
    { label: 'Tổng tiền', value: formatCurrencyVnd(order.totalAmount || 0) },
    {
      label: 'Phương thức thanh toán',
      value: showMockPayment ? mockT('title') : paymentMethodLabel(order.paymentMethod),
    },
    {
      label: 'Trạng thái thanh toán',
      value: (
        <StatusBadge
          status={order.paymentStatus || 'pending'}
          mapping={showMockPayment
            ? { ...statusBadgeMapping, pending: { label: mockT('unpaid'), variant: 'warning' } }
            : statusBadgeMapping}
        />
      ),
    },
    {
      label: 'Trạng thái đơn hàng',
      value: <StatusBadge status={order.status || 'pending'} mapping={statusBadgeMapping} />,
    },
    {
      label: 'Trạng thái duyệt đơn thuốc',
      value: order.prescriptionReviewStatus || 'NO_PRESCRIPTION_REQUIRED',
    },
    { label: 'Ngày tạo', value: formatDateTime(order.createdAt) },
    { label: 'Ngày cập nhật', value: formatDateTime(order.updatedAt) },
  ];

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <AppButton
          variant="outline"
          onClick={() => navigate(isPublicOrders ? ROUTE_PATHS.MY_ORDERS : ROUTE_PATHS.ADMIN_ORDERS)}
        >
          {t('public:publicAccount.orderDetail.actions.backToList')}
        </AppButton>
      </div>

      <AppPageHeader title={t('public:publicAccount.orderDetail.title', { code: order.code || order.id })} />

      {isPublicOrders && (
        <div data-testid="public-order-code" className="text-sm text-slate-600">
          {t('public:publicAccount.orderDetail.orderCode', { code: order.code || order.id })}
        </div>
      )}

      <AppCard className={isPublicOrders ? 'border-slate-200 shadow-none' : ''}>
        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2 xl:grid-cols-3">
          {infoFields.map((field) => (
            <div key={field.label} className="space-y-1 rounded-xl border border-border/70 bg-muted/20 p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {field.label}
              </div>
              <div
                data-testid={
                  field.label === 'Trạng thái đơn hàng'
                    ? isPublicOrders
                      ? 'public-order-status'
                      : 'order-status-badge'
                    : field.label === 'Trạng thái thanh toán'
                      ? isPublicOrders
                        ? 'public-payment-status'
                        : 'payment-status-badge'
                      : field.label === 'Trạng thái duyệt đơn thuốc'
                        ? 'public-prescription-review-status'
                        : undefined
                }
                className="break-words font-medium text-slate-900 dark:text-slate-100"
              >
                {field.value}
              </div>
            </div>
          ))}
          {!isPublicOrders && (
            <div className="space-y-1 rounded-xl border border-dashed border-border/70 bg-muted/10 p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                UUID nội bộ
              </div>
              <div className="break-all font-mono text-xs text-muted-foreground">{order.id}</div>
            </div>
          )}
        </div>
      </AppCard>

      {showMockPayment && (
        <section aria-label={mockT('title')} className="space-y-2">
          {canMockPay && (
            <div className="flex flex-wrap gap-2">
              <AppButton disabled={mockSubmitting} onClick={() => void runMockPayment('SUCCESS')}>
                {mockT('success')}
              </AppButton>
              <AppButton variant="outline" disabled={mockSubmitting} onClick={() => void runMockPayment('FAILURE')}>
                {mockT('failure')}
              </AppButton>
            </div>
          )}
          {mockFeedback && (canMockPay || mockSubmitting) && (
            <p role="status" className="text-sm text-slate-600">{mockFeedback}</p>
          )}
        </section>
      )}

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-sm dark:bg-card/95">
        <AppTable<OrderItem>
          tableTestId="order-items-table"
          columns={columns}
          data={order.items || []}
          rowKey={(item) => item.id}
        />
      </div>

      {!isPublicOrders && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-card">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1 text-sm font-medium">Trạng thái đơn hàng</div>
              <AppSelect
                value={selectedOrderStatus}
                onValueChange={setSelectedOrderStatus}
                options={[
                  { value: 'PENDING', label: 'Chờ xác nhận' },
                  { value: 'CONFIRMED', label: 'Đã xác nhận' },
                  { value: 'PROCESSING', label: 'Đang xử lý / giao hàng' },
                  { value: 'COMPLETED', label: 'Hoàn tất' },
                  { value: 'CANCELLED', label: 'Đã hủy' },
                ]}
              />
            </div>
            <div>
              <div className="mb-1 text-sm font-medium">Trạng thái thanh toán</div>
              <AppSelect
                value={selectedPaymentStatus}
                onValueChange={setSelectedPaymentStatus}
                options={[
                  { value: 'PENDING', label: 'Đang chờ / chưa thanh toán' },
                  { value: 'PAID', label: 'Đã thanh toán' },
                  { value: 'FAILED', label: 'Thanh toán thất bại' },
                  { value: 'REFUNDED', label: 'Đã hoàn tiền' },
                ]}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <AppButton
              data-testid="order-save-status-button"
              disabled={isSubmitting}
              onClick={async () => {
                try {
                  setIsSubmitting(true);
                  const updated = await orderApi.updateStatus(order.id, {
                    status: selectedOrderStatus,
                    paymentStatus: selectedPaymentStatus,
                  });
                  setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
                  setSelectedOrderStatus(updated.status || selectedOrderStatus);
                  setSelectedPaymentStatus(updated.paymentStatus || selectedPaymentStatus);
                  setMessage('Đã cập nhật trạng thái đơn hàng và thanh toán.');
                } catch {
                  setMessage('Không thể cập nhật. Đơn hoàn tất bắt buộc phải được thanh toán.');
                } finally {
                  setIsSubmitting(false);
                }
              }}
            >
              Lưu trạng thái
            </AppButton>
            <AppButton
              data-testid="order-cancel-button"
              variant="outline"
              disabled={!canCancelByAdmin || isSubmitting}
              onClick={async () => {
                try {
                  setIsSubmitting(true);
                  const updated = await orderApi.cancel(order.id);
                  setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
                  setSelectedOrderStatus(updated.status || 'CANCELLED');
                  setSelectedPaymentStatus(updated.paymentStatus || selectedPaymentStatus);
                  setMessage(t('public:publicAccount.orderDetail.messages.cancelSuccess'));
                } catch {
                  setMessage(t('public:publicAccount.orderDetail.messages.cancelFailed'));
                } finally {
                  setIsSubmitting(false);
                }
              }}
            >
              {t('public:publicAccount.orderDetail.actions.cancelOrder')}
            </AppButton>
            <AppButton
              data-testid="order-update-status-button"
              disabled={!nextStatus || isSubmitting}
              onClick={async () => {
                if (!nextStatus) return;
                try {
                  setIsSubmitting(true);
                  const updated = await orderApi.updateStatus(order.id, { status: nextStatus });
                  setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
                  setSelectedOrderStatus(updated.status || nextStatus);
                  setSelectedPaymentStatus(updated.paymentStatus || selectedPaymentStatus);
                  setMessage(t('public:publicAccount.orderDetail.messages.updateStatusSuccess'));
                } catch {
                  setMessage(t('public:publicAccount.orderDetail.messages.updateStatusFailed'));
                } finally {
                  setIsSubmitting(false);
                }
              }}
            >
              {t('public:publicAccount.orderDetail.actions.updateStatus')}
            </AppButton>
          </div>
        </div>
      )}

      {isPublicOrders && (
        <div className="flex gap-2">
          <AppButton
            data-testid="public-order-cancel-button"
            variant="outline"
            disabled={
              !['PENDING', 'WAITING_CONFIRMATION', 'WAITING_PRESCRIPTION_REVIEW'].includes(
                (order.status || '').toUpperCase(),
              )
            }
            onClick={async () => {
              try {
                const updated = await orderApi.cancel(order.id);
                setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
                setMessage(t('public:publicAccount.orderDetail.messages.cancelSuccess'));
              } catch {
                setMessage(t('public:publicAccount.orderDetail.messages.cancelFailed'));
              }
            }}
          >
            {t('public:publicAccount.orderDetail.actions.cancelOrder')}
          </AppButton>
          <AppButton
            data-testid="public-order-buy-again-button"
            onClick={async () => {
              const orderItems = order.items || [];
              let updatedCart: Cart | null = null;
              for (const item of orderItems) {
                updatedCart = await cartApi.addItem(item.productId, item.quantity);
              }
              if (updatedCart) setCartFromResponse(updatedCart);
              setMessage(t('public:publicAccount.orderDetail.messages.buyAgainSuccess'));
            }}
          >
            {t('public:publicAccount.orderDetail.actions.buyAgain')}
          </AppButton>
        </div>
      )}

      {message && <p className="text-sm text-slate-600">{message}</p>}

      <div className="pt-1">
        <AppButton
          variant="outline"
          onClick={() => navigate(isPublicOrders ? ROUTE_PATHS.MY_ORDERS : ROUTE_PATHS.ADMIN_ORDERS)}
        >
          {t('public:publicAccount.orderDetail.actions.backToOrders')}
        </AppButton>
      </div>
    </div>
  );

  if (isPublicOrders) {
    return (
      <div data-testid="public-order-detail-page" className="public-account-layout">
        <AccountNav />
        <div className="public-account-content">{content}</div>
      </div>
    );
  }

  return (
    <div data-testid="order-detail-page" className="space-y-4">
      {content}
    </div>
  );
};

export default OrderDetailPage;
