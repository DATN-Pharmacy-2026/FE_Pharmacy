import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Eye, SlidersHorizontal } from 'lucide-react';
import {
  AppBadge,
  AppCard,
  AppIconButton,
  AppPageHeader,
  AppPagination,
  RowActions,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  AppSelect,
  AppButton,
  type AppTableColumn,
} from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order } from '@services/commerce/commerce.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { prescriptionService } from '@services/public/prescription.service';
import AccountNav from '@components/public/AccountNav';
import { useTranslation } from 'react-i18next';

const OrdersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'public', 'common']);
  const location = useLocation();
  const isPublicOrders = location.pathname.startsWith('/my-orders');
  const [items, setItems] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');

  const detailPath = isPublicOrders ? ROUTE_PATHS.MY_ORDER_DETAIL : ROUTE_PATHS.ADMIN_ORDER_DETAIL;

  const renderOrderStatusBadge = (statusValue?: string) => {
    const value = (statusValue || 'PENDING').toUpperCase();
    if (value === 'COMPLETED') return <AppBadge className='bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'>{t('common:status.COMPLETED')}</AppBadge>;
    if (value === 'CONFIRMED') return <AppBadge className='bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'>{t('common:status.CONFIRMED')}</AppBadge>;
    if (value === 'CANCELED') return <AppBadge className='bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'>{t('common:status.CANCELED')}</AppBadge>;
    return <AppBadge className='bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'>{t('common:status.PENDING')}</AppBadge>;
  };

  const renderPaymentStatusBadge = (statusValue?: string) => {
    const value = (statusValue || 'PENDING').toUpperCase();
    if (value === 'PAID') return <AppBadge className='bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'>{t('common:status.PAID')}</AppBadge>;
    if (value === 'FAILED') return <AppBadge className='bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'>{t('common:status.FAILED')}</AppBadge>;
    return <AppBadge className='bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'>{t('common:status.PENDING')}</AppBadge>;
  };

  const load = async () => {
    try {
      setIsLoading(true);
      const query = {
        page,
        limit,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
      };
      const res = isPublicOrders ? await orderApi.listMy(query) : await orderApi.list(query);
      setItems(
        res.items.map((item) => ({
          ...item,
          prescriptionReviewStatus:
            item.prescriptionReviewStatus || prescriptionService.getOrderReviewStatus(item.id),
        })),
      );
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('common:states.unavailable'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, paymentStatus]);

  const cols: AppTableColumn<Order>[] = [
    { header: t('admin:orders.fields.orderNo'), cell: (o) => o.code || '-' },
    { header: t('common:labels.status'), cell: (o) => renderOrderStatusBadge(o.status) },
    { header: t('admin:orders.fields.paymentStatus'), cell: (o) => renderPaymentStatusBadge(o.paymentStatus) },
    {
      header: t('admin:orders.fields.prescriptionReviewStatus'),
      cell: (o) => (
        <span data-testid={isPublicOrders ? 'public-prescription-review-status' : undefined}>
          {o.prescriptionReviewStatus || 'NO_PRESCRIPTION_REQUIRED'}
        </span>
      ),
    },
    { header: t('common:labels.amount'), cell: (o) => formatCurrencyVnd(o.totalAmount || 0) },
    { header: t('common:labels.created'), cell: (o) => formatDateTime(o.createdAt) },
    {
      id: 'actions',
      header: <span className='sr-only'>{t('common:labels.actions')}</span>,
      className: 'text-right',
      cell: (o) => (
        <RowActions>
          <Link to={detailPath.replace(':id', o.id)}>
            <AppIconButton variant='view' icon={<Eye size={16} />} title={t('common:actions.view')} aria-label={t('common:actions.view')} />
          </Link>
        </RowActions>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant='table' />;
  if (error) return <ErrorState title={isPublicOrders ? t('publicAccount.ordersPage.title') : t('admin:orders.title')} message={error} retry={load} />;

  const content = (
    <div className='space-y-4'>
      <AppPageHeader
        title={isPublicOrders ? t('publicAccount.ordersPage.title') : t('admin:orders.title')}
        description={
          isPublicOrders
            ? t('publicAccount.ordersPage.description')
            : t('admin:orders.description', { defaultValue: 'Theo dõi đơn hàng, trạng thái xử lý và thanh toán.' })
        }
      />
      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>Bộ lọc</span>
          </div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <AppSelect
              placeholder={t('common:labels.status')}
              value={status || 'ALL'}
              onValueChange={(val) => {
                setStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'PENDING', label: 'Chờ xử lý' },
                { value: 'CONFIRMED', label: 'Đã xác nhận' },
                { value: 'COMPLETED', label: 'Hoàn tất' },
                { value: 'CANCELED', label: 'Đã hủy' },
              ]}
            />
            <AppSelect
              placeholder={t('common:labels.method')}
              value={paymentStatus || 'ALL'}
              onValueChange={(val) => {
                setPaymentStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả thanh toán' },
                { value: 'PENDING', label: 'Đang chờ' },
                { value: 'PAID', label: 'Đã thanh toán' },
                { value: 'FAILED', label: 'Thất bại' },
              ]}
            />
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton
              variant='ghost'
              size='sm'
              onClick={() => {
                setStatus('');
                setPaymentStatus('');
                setPage(1);
              }}
            >
              Đặt lại
            </AppButton>
          </div>
        </div>
      </AppCard>

      {items.length === 0 ? (
        <EmptyState title={t('admin:orders.empty')} description={t('admin:orders.emptyFiltered')} className='m-4' />
      ) : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'>
            <div data-testid={isPublicOrders ? 'public-order-list' : undefined}>
              <AppTable<Order>
                tableTestId='order-table'
                columns={cols}
                data={items}
                rowKey={(o) => o.id}
                rowTestId={isPublicOrders ? (() => 'public-order-item') : undefined}
              />
            </div>
          </div>
          {total > 0 && (
            <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      )}
    </div>
  );

  if (isPublicOrders) {
    return (
      <div data-testid='public-my-orders-page' className='public-account-layout'>
        <AccountNav />
        <div className='public-account-content'>{content}</div>
      </div>
    );
  }

  return (
    <div data-testid='admin-orders-page' className='space-y-4'>
      {content}
    </div>
  );
};

export default OrdersPage;
