import React, { useEffect, useState } from 'react';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { paymentApi } from '@services/commerce/commerce.api';
import type { Payment } from '@services/commerce/commerce.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';
import { useTranslation } from 'react-i18next';

const PaymentsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [items, setItems] = useState<Payment[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await paymentApi.list({ page, limit });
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

  useEffect(() => { load(); }, [page]);

  const cols: AppTableColumn<Payment>[] = [
    { header: 'ID', cell: (p) => p.id },
    { header: 'Order', cell: (p) => p.orderId || '-' },
    { header: t('common:labels.amount'), cell: (p) => formatCurrencyVnd(p.amount || 0) },
    { header: 'Method', cell: (p) => getStatusLabel(p.method || '') },
    { header: 'Provider', cell: (p) => p.provider || '-' },
    { header: t('common:labels.status'), cell: (p) => <span data-testid="payment-status-badge" className="text-xs px-2 py-1 rounded bg-slate-100">{getStatusLabel(p.status || '')}</span> },
  ];

  if (isLoading) return <LoadingState />;
  if (error && items.length === 0) return <ErrorState title={t('admin:payments.title')} message={error} retry={load} />;

  return (
    <div data-testid="payment-list-page" className="space-y-4">
      <h1 className="text-2xl font-bold">{t('admin:payments.title')}</h1>
      {items.length === 0 ? <EmptyState title={t('admin:payments.empty')} description={t('admin:payments.emptyDesc')} /> : (
        <>
          <AppTable<Payment> tableTestId="payment-table" columns={cols} data={items} rowKey={(p) => p.id} />
          <AppCard noPadding>
            <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
          </AppCard>
        </>
      )}
    </div>
  );
};

export default PaymentsPage;

