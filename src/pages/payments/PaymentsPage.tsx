import React, { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  AppCard,
  AppPagination,
  AppTable,
  AppPageHeader,
  AppInput,
  AppSelect,
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  type AppTableColumn,
} from '@components/common';
import { paymentApi } from '@services/commerce/commerce.api';
import type { Payment } from '@services/commerce/commerce.types';
import { formatCurrencyVnd } from '@utils/formatters';
import { getStatusLabel } from '@utils/statusLabels';

const PaymentsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [items, setItems] = useState<Payment[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [orderId, setOrderId] = useState('');

  const limit = 20;

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await paymentApi.list({
        page,
        limit,
        status: status || undefined,
        method: method || undefined,
      });
      
      // Client-side filtering of orderId if search is input
      let filtered = res.items;
      if (orderId.trim()) {
        filtered = filtered.filter(p => p.orderId?.toLowerCase().includes(orderId.toLowerCase().trim()));
      }
      
      setItems(filtered);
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
  }, [page, status, method, orderId]);

  const cols: AppTableColumn<Payment>[] = [
    { header: 'ID', cell: (p) => p.id },
    { header: 'Order', cell: (p) => p.orderId || '-' },
    { header: t('common:labels.amount'), cell: (p) => formatCurrencyVnd(p.amount || 0) },
    { header: 'Method', cell: (p) => getStatusLabel(p.method || '') },
    { header: 'Provider', cell: (p) => p.provider || '-' },
    {
      header: t('common:labels.status'),
      cell: (p) => (
        <span data-testid="payment-status-badge" className="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">
          {getStatusLabel(p.status || '')}
        </span>
      ),
    },
  ];

  if (isLoading && items.length === 0) return <LoadingState variant="table" />;
  if (error && items.length === 0) return <ErrorState title={t('admin:payments.title')} message={error} retry={load} />;

  return (
    <div data-testid="payment-list-page" className="space-y-4">
      <AppPageHeader
        title={t('admin:payments.title')}
        description="Quản lý lịch sử và trạng thái thanh toán đơn hàng."
      />

      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Bộ lọc</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AppInput
              label="Mã đơn hàng"
              placeholder="Nhập mã đơn hàng..."
              value={orderId}
              onChange={(e) => {
                setOrderId(e.target.value);
                setPage(1);
              }}
            />
            <AppSelect
              label="Trạng thái"
              placeholder="Chọn trạng thái"
              value={status || 'ALL'}
              onValueChange={(val) => {
                setStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'PENDING', label: 'Đang chờ' },
                { value: 'COMPLETED', label: 'Hoàn tất' },
                { value: 'FAILED', label: 'Thất bại' }
              ]}
            />
            <AppSelect
              label="Phương thức"
              placeholder="Chọn phương thức"
              value={method || 'ALL'}
              onValueChange={(val) => {
                setMethod(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả phương thức' },
                { value: 'CASH', label: 'Tiền mặt' },
                { value: 'COD', label: 'COD' },
                { value: 'BANK_TRANSFER', label: 'Chuyển khoản' },
                { value: 'VNPAY', label: 'VNPAY' }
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
                setOrderId('');
                setPage(1);
              }}
            >
              Đặt lại
            </AppButton>
          </div>
        </div>
      </AppCard>

      {items.length === 0 ? (
        <EmptyState title={t('admin:payments.empty')} description={t('admin:payments.emptyDesc')} />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<Payment> tableTestId="payment-table" columns={cols} data={items} rowKey={(p) => p.id} />
          </div>
          {total > 0 && (
            <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentsPage;

