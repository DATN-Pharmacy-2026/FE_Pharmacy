import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AppButton,
  AppCard,
  AppPageHeader,
  AppTable,
  ErrorState,
  LoadingState,
  StatusBadge,
  type AppTableColumn,
} from '@components/common';
import { orderApi } from '@services/commerce/commerce.api';
import type { Cart, Order, OrderItem } from '@services/commerce/commerce.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';
import { prescriptionService } from '@services/public/prescription.service';
import { cartApi } from '@services/commerce/commerce.api';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { setCartFromResponse } = useCartState();

  const load = async () => {
    try {
      setIsLoading(true);
      const data = await orderApi.detail(id);
      setOrder({
        ...data,
        prescriptionReviewStatus:
          data.prescriptionReviewStatus || prescriptionService.getOrderReviewStatus(data.id),
      });
      setError(null);
    } catch {
      setError(t('public:publicAccount.orderDetail.messages.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (isLoading) return <LoadingState />;
  if (error || !order) {
    return (
      <ErrorState
        title={t('public:publicAccount.orderDetail.errorTitle')}
        message={error || t('public:publicAccount.orderDetail.messages.notFound')}
        retry={load}
      />
    );
  }

  const columns: AppTableColumn<OrderItem>[] = [
    { header: t('public:publicAccount.orderDetail.fields.product'), cell: (item) => item.productName || item.productId },
    { header: 'SKU', cell: (item) => item.sku || '-' },
    { header: t('public:publicAccount.orderDetail.fields.quantity'), cell: (item) => item.quantity },
    { header: t('public:publicAccount.orderDetail.fields.unitPrice'), cell: (item) => formatCurrencyVnd(item.unitPrice) },
    { header: t('public:publicAccount.orderDetail.fields.lineTotal'), cell: (item) => formatCurrencyVnd(item.lineTotal ?? item.unitPrice * item.quantity) },
  ];

  const upperStatus = (order.status || '').toUpperCase();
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
    return t(`public:publicAccount.orderDetail.paymentMethods.${method}`, { defaultValue: getStatusLabel(value) });
  };

  const content = (
    <div className='space-y-4'>
      <div className='flex items-center justify-between gap-2'>
        <AppButton
          variant='outline'
          onClick={() => navigate(isPublicOrders ? ROUTE_PATHS.MY_ORDERS : ROUTE_PATHS.ADMIN_ORDERS)}
        >
          {t('public:publicAccount.orderDetail.actions.backToList')}
        </AppButton>
      </div>
      <AppPageHeader title={t('public:publicAccount.orderDetail.title', { code: order.code || order.id })} />
      {isPublicOrders && (
        <div data-testid='public-order-code' className='text-sm text-slate-600'>
          {t('public:publicAccount.orderDetail.orderCode', { code: order.code || order.id })}
        </div>
      )}
      <AppCard className={isPublicOrders ? 'border-slate-200 shadow-none' : ''}>
        <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-4'>
          <div>
            <div className='text-muted-foreground'>{t('public:publicAccount.orderDetail.fields.orderStatus')}</div>
            <div data-testid={isPublicOrders ? 'public-order-status' : 'order-status-badge'} className='font-medium'>
              <StatusBadge status={order.status || 'pending'} mapping={statusBadgeMapping} />
            </div>
          </div>
          <div>
            <div className='text-muted-foreground'>{t('public:publicAccount.orderDetail.fields.paymentStatus')}</div>
            <div data-testid={isPublicOrders ? 'public-payment-status' : 'payment-status-badge'} className='font-medium'>
              <StatusBadge status={order.paymentStatus || 'pending'} mapping={statusBadgeMapping} />
            </div>
          </div>
          <div>
            <div className='text-muted-foreground'>{t('public:publicAccount.orderDetail.fields.method')}</div>
            <div className='font-medium'>{paymentMethodLabel(order.paymentMethod)}</div>
          </div>
          <div>
            <div className='text-muted-foreground'>{t('public:publicAccount.orderDetail.fields.prescriptionReviewStatus')}</div>
            <div data-testid='public-prescription-review-status' className='font-medium text-amber-700'>
              {order.prescriptionReviewStatus || 'NO_PRESCRIPTION_REQUIRED'}
            </div>
          </div>
        </div>
      </AppCard>

      <AppTable<OrderItem> tableTestId='order-items-table' columns={columns} data={order.items || []} rowKey={(item) => item.id} />

      {!isPublicOrders && (
        <div className='flex gap-2'>
          <AppButton
            data-testid='order-cancel-button'
            variant='outline'
            disabled={!canCancelByAdmin || isSubmitting}
            onClick={async () => {
              try {
                setIsSubmitting(true);
                const updated = await orderApi.cancel(order.id);
                setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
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
            data-testid='order-update-status-button'
            disabled={!nextStatus || isSubmitting}
            onClick={async () => {
              if (!nextStatus) return;
              try {
                setIsSubmitting(true);
                const updated = await orderApi.updateStatus(order.id, { status: nextStatus });
                setOrder((prev) => (prev ? { ...prev, ...updated } : prev));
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
      )}
      {isPublicOrders && (
        <div className='flex gap-2'>
          <AppButton
            data-testid='public-order-cancel-button'
            variant='outline'
            disabled={!['PENDING', 'WAITING_CONFIRMATION', 'WAITING_PRESCRIPTION_REVIEW'].includes((order.status || '').toUpperCase())}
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
            data-testid='public-order-buy-again-button'
            onClick={async () => {
              const orderItems = order.items || [];
              let updatedCart: Cart | null = null;
              for (const item of orderItems) {
                updatedCart = await cartApi.addItem(item.productId, item.quantity);
              }
              if (updatedCart) {
                setCartFromResponse(updatedCart);
              }
              setMessage(t('public:publicAccount.orderDetail.messages.buyAgainSuccess'));
            }}
          >
            {t('public:publicAccount.orderDetail.actions.buyAgain')}
          </AppButton>
        </div>
      )}
      {message && <p className='text-sm text-slate-600'>{message}</p>}
      <div className='pt-1'>
        <AppButton
          variant='outline'
          onClick={() => navigate(isPublicOrders ? ROUTE_PATHS.MY_ORDERS : ROUTE_PATHS.ADMIN_ORDERS)}
        >
          {t('public:publicAccount.orderDetail.actions.backToOrders')}
        </AppButton>
      </div>
    </div>
  );

  if (isPublicOrders) {
    return (
      <div data-testid='public-order-detail-page' className='public-account-layout'>
        <AccountNav />
        <div className='public-account-content'>{content}</div>
      </div>
    );
  }

  return (
    <div data-testid='order-detail-page' className='space-y-4'>
      {content}
    </div>
  );
};

export default OrderDetailPage;
