import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Eye } from 'lucide-react';
import {
  AppBadge,
  AppCard,
  AppFilterPanel,
  AppIconButton,
  AppPageHeader,
  AppPagination,
  RowActions,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  type AppTableColumn,
} from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { orderApi } from '@services/commerce/commerce.api';
import type { Order } from '@services/commerce/commerce.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import { prescriptionService } from '@services/public/prescription.service';
import { accountService } from '@services/public/account.service';
import AccountNav from '@components/public/AccountNav';
import { useTranslation } from 'react-i18next';

const OrdersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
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
    if (value === 'COMPLETED') return <AppBadge className='bg-green-100 text-green-700 border-green-200'>COMPLETED</AppBadge>;
    if (value === 'CONFIRMED') return <AppBadge className='bg-blue-100 text-blue-700 border-blue-200'>CONFIRMED</AppBadge>;
    if (value === 'CANCELED') return <AppBadge className='bg-red-100 text-red-700 border-red-200'>CANCELED</AppBadge>;
    return <AppBadge className='bg-amber-100 text-amber-700 border-amber-200'>PENDING</AppBadge>;
  };

  const renderPaymentStatusBadge = (statusValue?: string) => {
    const value = (statusValue || 'PENDING').toUpperCase();
    if (value === 'PAID') return <AppBadge className='bg-green-100 text-green-700 border-green-200'>PAID</AppBadge>;
    if (value === 'FAILED') return <AppBadge className='bg-red-100 text-red-700 border-red-200'>FAILED</AppBadge>;
    return <AppBadge className='bg-amber-100 text-amber-700 border-amber-200'>PENDING</AppBadge>;
  };

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await orderApi.list({
        page,
        limit,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
      });
      setItems(
        res.items.map((item) => ({
          ...item,
          status: accountService.getOrderStatusOverride(item.id) || item.status,
          prescriptionReviewStatus:
            item.prescriptionReviewStatus || prescriptionService.getOrderReviewStatus(item.id),
        })),
      );
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('admin:orders.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, paymentStatus]);

  const cols: AppTableColumn<Order>[] = [
    {
      header: t('common:labels.code'),
      cell: (o) => <span data-testid={isPublicOrders ? 'public-order-code' : undefined}>{o.code || o.id}</span>,
    },
    {
      header: t('common:labels.status'),
      cell: (o) => (
        <span data-testid={isPublicOrders ? 'public-order-status' : undefined}>
          {renderOrderStatusBadge(o.status)}
        </span>
      ),
    },
    {
      header: 'Thanh toan',
      cell: (o) => (
        <span data-testid={isPublicOrders ? 'public-payment-status' : undefined}>
          {renderPaymentStatusBadge(o.paymentStatus)}
        </span>
      ),
    },
    {
      header: 'Duyet toa',
      cell: (o) => (
        <span data-testid={isPublicOrders ? 'public-prescription-review-status' : undefined}>
          {o.prescriptionReviewStatus || 'NO_PRESCRIPTION_REQUIRED'}
        </span>
      ),
    },
    {
      header: t('common:labels.amount'),
      cell: (o) => <span className='font-bold text-[#0052CC]'>{formatCurrencyVnd(o.totalAmount || 0)}</span>,
    },
    { header: t('common:labels.created'), cell: (o) => formatDateTime(o.createdAt) },
    {
      id: 'actions',
      header: t('common:labels.actions'),
      className: 'text-right',
      cell: (o) => (
        <RowActions>
          <Link to={detailPath.replace(':id', o.id)}>
            <AppIconButton
              data-testid='order-detail-button'
              variant='view'
              icon={<Eye size={16} />}
              aria-label={t('common:actions.view')}
              title={t('common:actions.view')}
            />
          </Link>
        </RowActions>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant='table' />;
  if (error) return <ErrorState title={t('admin:orders.title')} message={error} retry={load} />;

  const content = (
    <div className='space-y-4'>
      <AppPageHeader
        title={isPublicOrders ? 'Don hang cua toi' : t('admin:orders.title')}
        description={
          isPublicOrders
            ? 'Theo doi trang thai don hang va thanh toan cua ban.'
            : 'Theo doi don hang, trang thai xu ly va thanh toan.'
        }
      />
      <AppFilterPanel
        onReset={() => {
          setStatus('');
          setPaymentStatus('');
          setPage(1);
        }}
      >
        <select
          data-testid='order-status-filter'
          className='h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900'
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value=''>{t('common:labels.status')}</option>
          <option value='PENDING'>Cho xu ly</option>
          <option value='CONFIRMED'>Da xac nhan</option>
          <option value='COMPLETED'>Hoan tat</option>
          <option value='CANCELED'>Da huy</option>
        </select>
        <select
          data-testid='order-payment-status-filter'
          className='h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900'
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value=''>{t('common:labels.method')}</option>
          <option value='PENDING'>Dang cho</option>
          <option value='PAID'>Da thanh toan</option>
          <option value='FAILED'>That bai</option>
        </select>
      </AppFilterPanel>

      <AppCard noPadding>
        {items.length === 0 ? (
          <EmptyState title={t('admin:orders.empty')} description={t('admin:orders.emptyFiltered')} className='m-4' />
        ) : (
          <>
            <div data-testid={isPublicOrders ? 'public-order-list' : undefined}>
              <AppTable<Order>
                tableTestId='order-table'
                columns={cols}
                data={items}
                rowKey={(o) => o.id}
                rowTestId={isPublicOrders ? (() => 'public-order-item') : undefined}
              />
            </div>
            <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </AppCard>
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
