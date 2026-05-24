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
import type { Order, OrderItem } from '@services/commerce/commerce.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';
import { prescriptionService } from '@services/public/prescription.service';
import { cartApi } from '@services/commerce/commerce.api';
import { useCartState } from '@stores/cart.store';
import AccountNav from '@components/public/AccountNav';
import { ROUTE_PATHS } from '@routes/route-paths';

const OrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isPublicOrders = location.pathname.startsWith('/my-orders');
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { refreshCart } = useCartState();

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
      setError('Khong tai duoc chi tiet don hang.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  if (isLoading) return <LoadingState />;
  if (error || !order) {
    return <ErrorState title='Loi chi tiet don hang' message={error || 'Khong tim thay don hang.'} retry={load} />;
  }

  const columns: AppTableColumn<OrderItem>[] = [
    { header: 'San pham', cell: (i) => i.productName || i.productId },
    { header: 'SKU', cell: (i) => i.sku || '-' },
    { header: 'SL', cell: (i) => i.quantity },
    { header: 'Don gia', cell: (i) => formatCurrencyVnd(i.unitPrice) },
    { header: 'Thanh tien', cell: (i) => formatCurrencyVnd(i.lineTotal ?? i.unitPrice * i.quantity) },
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

  const content = (
    <div className='space-y-4'>
      <div className='flex items-center justify-between gap-2'>
        <AppButton
          variant='outline'
          onClick={() => navigate(isPublicOrders ? ROUTE_PATHS.MY_ORDERS : ROUTE_PATHS.ADMIN_ORDERS)}
        >
          Quay lại danh sách
        </AppButton>
      </div>
      <AppPageHeader title={`Chi tiet don hang ${order.code || order.id}`} />
      {isPublicOrders && <div data-testid='public-order-code' className='text-sm text-slate-600'>Ma don: {order.code || order.id}</div>}
      <AppCard className={isPublicOrders ? 'border-slate-200 shadow-none' : ''}>
        <div className='grid grid-cols-1 gap-3 text-sm md:grid-cols-4'>
          <div>
            <div className='text-muted-foreground'>Trang thai don</div>
            <div data-testid={isPublicOrders ? 'public-order-status' : 'order-status-badge'} className='font-medium'>
              <StatusBadge status={order.status || 'pending'} />
            </div>
          </div>
          <div>
            <div className='text-muted-foreground'>Trang thai thanh toan</div>
            <div data-testid={isPublicOrders ? 'public-payment-status' : 'payment-status-badge'} className='font-medium'>
              <StatusBadge status={order.paymentStatus || 'pending'} />
            </div>
          </div>
          <div>
            <div className='text-muted-foreground'>Phuong thuc</div>
            <div className='font-medium'>{getStatusLabel(order.paymentMethod || '')}</div>
          </div>
          <div>
            <div className='text-muted-foreground'>Duyet toa</div>
            <div data-testid='public-prescription-review-status' className='font-medium text-amber-700'>
              {order.prescriptionReviewStatus || 'NO_PRESCRIPTION_REQUIRED'}
            </div>
          </div>
        </div>
      </AppCard>

      <AppTable<OrderItem> tableTestId='order-items-table' columns={columns} data={order.items || []} rowKey={(i) => i.id} />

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
                setMessage('Don hang da duoc huy.');
              } catch {
                setMessage('Khong the huy don hang luc nay.');
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            Huy don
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
                setMessage('Da cap nhat trang thai don hang.');
              } catch {
                setMessage('Khong the cap nhat trang thai don hang.');
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            Cap nhat trang thai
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
                setMessage('Don hang da duoc huy.');
              } catch {
                setMessage('Khong the huy don hang luc nay.');
              }
            }}
          >
            Huy don
          </AppButton>
          <AppButton
            data-testid='public-order-buy-again-button'
            onClick={async () => {
              const items = order.items || [];
              for (const item of items) {
                await cartApi.addItem(item.productId, item.quantity);
              }
              await refreshCart();
              setMessage('Da them lai san pham vao gio hang.');
            }}
          >
            Mua lai
          </AppButton>
        </div>
      )}
      {message && <p className='text-sm text-slate-600'>{message}</p>}
      <div className='pt-1'>
        <AppButton
          variant='outline'
          onClick={() => navigate(isPublicOrders ? ROUTE_PATHS.MY_ORDERS : ROUTE_PATHS.ADMIN_ORDERS)}
        >
          Về danh sách đơn hàng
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
