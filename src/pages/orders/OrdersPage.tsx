import React, { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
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
import { getStatusLabel } from '@utils/statusLabels';

const OrdersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'public', 'common']);
  const location = useLocation();
  const [searchParams] = useSearchParams();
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

  useEffect(() => {
    const statusParam = searchParams.get('status');
    const paymentStatusParam = searchParams.get('paymentStatus');
    if (statusParam) setStatus(statusParam);
    if (paymentStatusParam) setPaymentStatus(paymentStatusParam);
    setPage(1);
  }, [searchParams]);

  const detailPath = isPublicOrders ? ROUTE_PATHS.MY_ORDER_DETAIL : ROUTE_PATHS.ADMIN_ORDER_DETAIL;
  const orderStatusLabel = (statusValue: string) => t(`public:publicAccount.ordersPage.statusLabels.${statusValue}`);
  const paymentStatusLabel = (statusValue: string) => t(`public:publicAccount.ordersPage.paymentLabels.${statusValue}`);
  const paymentMethodLabel = (value?: string | null) => {
    const method = (value || '').toUpperCase();
    if (!method) return '-';
    return t(`public:publicAccount.orderDetail.paymentMethods.${method}`, {
      defaultValue: getStatusLabel(value),
    });
  };

  const renderOrderStatusBadge = (statusValue?: string) => {
    const value = (statusValue || 'PENDING').toUpperCase();
    if (value === 'COMPLETED') return <AppBadge className='bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'>{orderStatusLabel('COMPLETED')}</AppBadge>;
    if (value === 'CONFIRMED') return <AppBadge className='bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'>{orderStatusLabel('CONFIRMED')}</AppBadge>;
    if (value === 'PROCESSING') return <AppBadge className='bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25'>{orderStatusLabel('PROCESSING')}</AppBadge>;
    if (value === 'CANCELED') return <AppBadge className='bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'>{orderStatusLabel('CANCELED')}</AppBadge>;
    return <AppBadge className='bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'>{orderStatusLabel('PENDING')}</AppBadge>;
  };

  const renderPaymentStatusBadge = (statusValue?: string) => {
    const value = (statusValue || 'PENDING').toUpperCase();
    if (value === 'PAID') return <AppBadge className='bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'>{paymentStatusLabel('PAID')}</AppBadge>;
    if (value === 'FAILED') return <AppBadge className='bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'>{paymentStatusLabel('FAILED')}</AppBadge>;
    return <AppBadge className='bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'>{paymentStatusLabel('PENDING')}</AppBadge>;
  };

  const renderPaymentMethodChip = (value?: string | null) => (
    <span className='inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'>
      {paymentMethodLabel(value)}
    </span>
  );

  const renderPrescriptionStatusChip = (value?: string | null) => {
    const statusValue = (value || 'NO_PRESCRIPTION_REQUIRED').toUpperCase();
    const isRequiredFlow = statusValue !== 'NO_PRESCRIPTION_REQUIRED';
    return (
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
          isRequiredFlow
            ? 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
            : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300'
        }`}
      >
        {statusValue}
      </span>
    );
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

  const cols: AppTableColumn<Order>[] = isPublicOrders
    ? [
        { header: t('admin:orders.fields.orderNo'), cell: (o) => o.code || '-' },
        { header: t('public:publicAccount.orderDetail.fields.orderStatus'), cell: (o) => renderOrderStatusBadge(o.status) },
        { header: t('public:publicAccount.orderDetail.fields.paymentStatus'), cell: (o) => renderPaymentStatusBadge(o.paymentStatus) },
        {
          header: t('admin:orders.fields.prescriptionReviewStatus'),
          cell: (o) => (
            <span data-testid='public-prescription-review-status'>
              {o.prescriptionReviewStatus || 'NO_PRESCRIPTION_REQUIRED'}
            </span>
          ),
        },
        { header: t('public:publicAccount.orderDetail.fields.amount'), cell: (o) => formatCurrencyVnd(o.totalAmount || 0) },
        { header: t('public:publicAccount.orderDetail.fields.created'), cell: (o) => formatDateTime(o.createdAt) },
        {
          id: 'actions',
          header: <span className='sr-only'>{t('public:publicAccount.orderDetail.fields.actions')}</span>,
          className: 'text-right',
          cell: (o) => (
            <RowActions>
              <Link to={detailPath.replace(':id', o.id)}>
                <AppIconButton variant='view' icon={<Eye size={16} />} title={t('public:publicAccount.orderDetail.actions.view')} aria-label={t('public:publicAccount.orderDetail.actions.view')} />
              </Link>
            </RowActions>
          ),
        },
      ]
    : [
        {
          header: t('admin:orders.fields.orderNo'),
          headerClassName: 'min-w-[160px]',
          cellClassName: 'align-top',
          cell: (o) => (
            <div className='space-y-1'>
              <div className='whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100'>{o.code || '-'}</div>
              <div className='text-xs text-muted-foreground'>{o.id.slice(0, 8)}</div>
            </div>
          ),
        },
        {
          header: 'Khách hàng',
          headerClassName: 'min-w-[180px]',
          cellClassName: 'align-top',
          cell: (o) => (
            <div className='space-y-1'>
              <div className='font-medium text-slate-900 dark:text-slate-100'>{o.customerName || '-'}</div>
              <div className='text-xs text-muted-foreground'>{o.customerEmail || 'Không có email'}</div>
            </div>
          ),
        },
        {
          header: 'Số điện thoại',
          headerClassName: 'min-w-[130px]',
          cellClassName: 'align-top',
          cell: (o) => <span className='whitespace-nowrap font-mono text-sm text-slate-700 dark:text-slate-200'>{o.customerPhone || '-'}</span>,
        },
        {
          header: t('public:publicAccount.orderDetail.fields.orderStatus'),
          headerClassName: 'min-w-[140px] text-center',
          cellClassName: 'text-center align-top',
          cell: (o) => renderOrderStatusBadge(o.status),
        },
        {
          header: t('public:publicAccount.orderDetail.fields.paymentStatus'),
          headerClassName: 'min-w-[150px] text-center',
          cellClassName: 'text-center align-top',
          cell: (o) => renderPaymentStatusBadge(o.paymentStatus),
        },
        {
          header: t('admin:orders.fields.prescriptionReviewStatus'),
          headerClassName: 'min-w-[170px] text-center',
          cellClassName: 'text-center align-top',
          cell: (o) => renderPrescriptionStatusChip(o.prescriptionReviewStatus),
        },
        {
          header: 'Phương thức thanh toán',
          headerClassName: 'min-w-[150px] text-center',
          cellClassName: 'text-center align-top',
          cell: (o) => renderPaymentMethodChip(o.paymentMethod),
        },
        {
          header: t('public:publicAccount.orderDetail.fields.amount'),
          headerClassName: 'min-w-[140px] text-right',
          cellClassName: 'text-right align-top',
          cell: (o) => <span className='whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100'>{formatCurrencyVnd(o.totalAmount || 0)}</span>,
        },
        {
          header: t('public:publicAccount.orderDetail.fields.created'),
          headerClassName: 'min-w-[155px]',
          cellClassName: 'align-top',
          cell: (o) => {
            const [time = '-', date = ''] = formatDateTime(o.createdAt).split(' ');
            return (
              <div className='space-y-1 whitespace-nowrap'>
                <div className='font-medium text-slate-900 dark:text-slate-100'>{time}</div>
                <div className='text-xs text-muted-foreground'>{date}</div>
              </div>
            );
          },
        },
        {
          id: 'actions',
          header: <span className='sr-only'>{t('public:publicAccount.orderDetail.fields.actions')}</span>,
          headerClassName: 'w-20 text-right',
          cellClassName: 'w-20 text-right align-top',
          cell: (o) => (
            <RowActions>
              <Link to={detailPath.replace(':id', o.id)}>
                <AppIconButton variant='view' icon={<Eye size={16} />} title={t('public:publicAccount.orderDetail.actions.view')} aria-label={t('public:publicAccount.orderDetail.actions.view')} />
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
            : t('admin:orders.description', { defaultValue: t('public:publicAccount.ordersPage.adminDescriptionFallback') })
        }
      />
      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>{t('public:publicAccount.ordersPage.filterTitle')}</span>
          </div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <AppSelect
              placeholder={t('public:publicAccount.orderDetail.fields.orderStatus')}
              value={status || 'ALL'}
              onValueChange={(val) => {
                setStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: t('public:publicAccount.ordersPage.statusOptions.all') },
                { value: 'PENDING', label: orderStatusLabel('PENDING') },
                { value: 'CONFIRMED', label: orderStatusLabel('CONFIRMED') },
                { value: 'PROCESSING', label: orderStatusLabel('PROCESSING') },
                { value: 'COMPLETED', label: orderStatusLabel('COMPLETED') },
                { value: 'CANCELED', label: orderStatusLabel('CANCELED') },
              ]}
            />
            <AppSelect
              placeholder={t('public:publicAccount.orderDetail.fields.paymentStatus')}
              value={paymentStatus || 'ALL'}
              onValueChange={(val) => {
                setPaymentStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: t('public:publicAccount.ordersPage.paymentOptions.all') },
                { value: 'PENDING', label: paymentStatusLabel('PENDING') },
                { value: 'PAID', label: paymentStatusLabel('PAID') },
                { value: 'FAILED', label: paymentStatusLabel('FAILED') },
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
              {t('public:publicAccount.ordersPage.resetFilters')}
            </AppButton>
          </div>
        </div>
      </AppCard>

      {items.length === 0 ? (
        <EmptyState title={t('admin:orders.empty')} description={t('admin:orders.emptyFiltered')} className='m-4' />
      ) : (
        <div className='space-y-4'>
          <div className='overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-sm dark:bg-card/95'>
            <div data-testid={isPublicOrders ? 'public-order-list' : undefined}>
              <AppTable<Order>
                tableTestId='order-table'
                columns={cols}
                data={items}
                rowKey={(o) => o.id}
                rowTestId={isPublicOrders ? (() => 'public-order-item') : undefined}
                className={!isPublicOrders ? 'admin-orders-table [&_[data-slot=table]]:min-w-[1320px]' : undefined}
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
