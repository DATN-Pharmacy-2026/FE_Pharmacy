import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppSelect,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  RowActions,
  type AppTableColumn,
} from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { paymentApi } from '@services/commerce/commerce.api';
import type { Payment } from '@services/commerce/commerce.types';
import { formatCurrencyVnd, formatDateTime } from '@utils/formatters';
import {
  formatPaymentMethod,
  formatPaymentStatus,
  getStatusBadgeClassName,
} from '@utils/statusLabels';

const PaymentsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [items, setItems] = useState<Payment[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [search, setSearch] = useState('');

  const limit = 20;

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await paymentApi.list({
        page,
        limit,
        q: search.trim() || undefined,
        status: status || undefined,
        method: method || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (e?.response?.status === 404) setError(t('common:states.unavailable'));
      else setError(t('admin:payments.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, method, search]);

  const renderPaymentStatusBadge = (value?: string | null) => (
    <AppBadge className={getStatusBadgeClassName(value)}>
      {formatPaymentStatus(value)}
    </AppBadge>
  );

  const cols: AppTableColumn<Payment>[] = [
    {
      header: 'Mã đơn hàng',
      headerClassName: 'min-w-[170px]',
      cellClassName: 'align-top',
      cell: (payment) => (
        <div className="space-y-1">
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            {payment.paymentCode || payment.orderCode || '-'}
          </div>
          <div className="text-xs text-muted-foreground">
            {payment.orderCode ? `Đơn: ${payment.orderCode}` : 'Không có mã đơn'}
          </div>
        </div>
      ),
    },
    {
      header: 'Khách hàng',
      headerClassName: 'min-w-[180px]',
      cellClassName: 'align-top',
      cell: (payment) => (
        <div className="space-y-1">
          <div className="font-medium text-slate-900 dark:text-slate-100">
            {payment.customerName || '-'}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {payment.shippingAddress || 'Không có địa chỉ'}
          </div>
        </div>
      ),
    },
    {
      header: 'Số điện thoại',
      headerClassName: 'min-w-[130px]',
      cellClassName: 'align-top',
      cell: (payment) => (
        <span className="whitespace-nowrap font-mono text-sm text-slate-700 dark:text-slate-200">
          {payment.customerPhone || '-'}
        </span>
      ),
    },
    {
      header: 'Số tiền',
      headerClassName: 'min-w-[130px] text-right',
      cellClassName: 'text-right align-top',
      cell: (payment) => (
        <span className="whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100">
          {formatCurrencyVnd(payment.amount || 0)}
        </span>
      ),
    },
    {
      header: 'Phương thức thanh toán',
      headerClassName: 'min-w-[150px] text-center',
      cellClassName: 'text-center align-top',
      cell: (payment) => (
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
          {formatPaymentMethod(payment.method || '')}
        </span>
      ),
    },
    {
      header: 'Nhà cung cấp',
      headerClassName: 'min-w-[120px] text-center',
      cellClassName: 'text-center align-top',
      cell: (payment) => payment.provider || '-',
    },
    {
      header: 'Trạng thái thanh toán',
      headerClassName: 'min-w-[160px] text-center',
      cellClassName: 'text-center align-top',
      cell: (payment) => (
        <span data-testid="payment-status-badge">
          {renderPaymentStatusBadge(payment.status)}
        </span>
      ),
    },
    {
      header: 'Ngày tạo',
      headerClassName: 'min-w-[155px]',
      cellClassName: 'align-top',
      cell: (payment) => {
        const [time = '-', date = ''] = formatDateTime(payment.createdAt).split(' ');
        return (
          <div className="space-y-1 whitespace-nowrap">
            <div className="font-medium text-slate-900 dark:text-slate-100">{time}</div>
            <div className="text-xs text-muted-foreground">{date}</div>
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: 'Xem chi tiết',
      headerClassName: 'w-24 text-right',
      cellClassName: 'w-24 text-right align-top',
      cell: (payment) =>
        payment.orderId ? (
          <RowActions>
            <Link to={ROUTE_PATHS.ADMIN_ORDER_DETAIL.replace(':id', payment.orderId)}>
              <AppIconButton
                variant="view"
                icon={<Eye size={16} />}
                title={t('common:actions.view')}
                aria-label={t('common:actions.view')}
              />
            </Link>
          </RowActions>
        ) : (
          '-'
        ),
    },
  ];

  if (isLoading && items.length === 0) return <LoadingState variant="table" />;
  if (error && items.length === 0) {
    return <ErrorState title={t('admin:payments.title')} message={error} retry={load} />;
  }

  return (
    <div data-testid="payment-list-page" className="space-y-4">
      <AppPageHeader title={t('admin:payments.title')} description={t('admin:payments.description')} />

      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">{t('admin:payments.filterTitle')}</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AppInput
              label={t('admin:payments.fields.orderCode')}
              placeholder={t('admin:payments.placeholders.orderCode')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <AppSelect
              label={t('common:labels.status')}
              placeholder={t('admin:payments.placeholders.status')}
              value={status || 'ALL'}
              onValueChange={(val) => {
                setStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: t('admin:payments.options.allStatuses') },
                { value: 'PENDING', label: formatPaymentStatus('PENDING') },
                { value: 'PAID', label: formatPaymentStatus('PAID') },
                { value: 'FAILED', label: formatPaymentStatus('FAILED') },
              ]}
            />
            <AppSelect
              label={t('common:labels.method')}
              placeholder={t('admin:payments.placeholders.method')}
              value={method || 'ALL'}
              onValueChange={(val) => {
                setMethod(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: t('admin:payments.options.allMethods') },
                { value: 'CASH', label: 'CASH' },
                { value: 'COD', label: formatPaymentMethod('COD') },
                { value: 'BANK_TRANSFER', label: formatPaymentMethod('BANK_TRANSFER') },
                { value: 'VNPAY', label: 'VNPAY' },
                { value: 'MOMO', label: formatPaymentMethod('MOMO') },
              ]}
            />
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
            <AppButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatus('');
                setMethod('');
                setSearch('');
                setPage(1);
              }}
            >
              {t('common:actions.reset')}
            </AppButton>
          </div>
        </div>
      </AppCard>

      {items.length === 0 ? (
        <EmptyState title={t('admin:payments.empty')} description={t('admin:payments.emptyDesc')} />
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-white/90 shadow-sm dark:bg-card/95">
            <AppTable<Payment>
              tableTestId="payment-table"
              columns={cols}
              data={items}
              rowKey={(payment) => payment.id}
              className="admin-orders-table [&_[data-slot=table]]:min-w-[1280px]"
            />
          </div>
          {total > 0 && (
            <AppPagination
              page={page}
              limit={limit}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;
