import React, { useEffect, useState, useCallback } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { batchApi } from '@services/operation/operation.api';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppSelect,
  AppTable,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import type { BatchRow } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';

const STATUS_OPTIONS = [
  { label: 'Tất cả trạng thái', value: '__ALL__' },
  { label: 'Đang hoạt động', value: 'ACTIVE' },
  { label: 'Kiểm dịch', value: 'QUARANTINED' },
  { label: 'Đã hết hạn', value: 'EXPIRED' },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: 'Hoạt động', cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  QUARANTINED: { label: 'Kiểm dịch', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' },
  EXPIRED: { label: 'Hết hạn', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const getExpiryStatus = (expiryDate?: string) => {
  if (!expiryDate) return { label: 'Không rõ', cls: 'bg-muted text-muted-foreground border-border' };
  const days = Math.ceil((new Date(expiryDate).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: 'Đã hết hạn', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' };
  if (days <= 30) return { label: `Còn ${days} ngày`, cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' };
  return { label: 'Còn hạn', cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' };
};

const formatDateInput = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const BatchesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<BatchRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Draft filter state
  const [batchNo, setBatchNo] = useState('');
  const [productId, setProductId] = useState('');
  const [status, setStatus] = useState('__ALL__');
  const [expiryDateFrom, setExpiryDateFrom] = useState('');
  const [expiryDateTo, setExpiryDateTo] = useState('');

  // Applied filter state
  const [appliedBatchNo, setAppliedBatchNo] = useState('');
  const [appliedProductId, setAppliedProductId] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedExpiryFrom, setAppliedExpiryFrom] = useState('');
  const [appliedExpiryTo, setAppliedExpiryTo] = useState('');

  useEffect(() => {
    const nextBatchNo = searchParams.get('batchNo') || '';
    const nextProductId = searchParams.get('productId') || '';
    const nextStatus = searchParams.get('status') || '__ALL__';
    const nextExpiryFrom = searchParams.get('expiryDateFrom') || '';
    let nextExpiryTo = searchParams.get('expiryDateTo') || '';

    if (searchParams.get('expiryStatus') === 'EXPIRING_SOON' && !nextExpiryTo) {
      const soonDate = new Date();
      soonDate.setDate(soonDate.getDate() + 30);
      nextExpiryTo = formatDateInput(soonDate);
    }

    setBatchNo(nextBatchNo);
    setProductId(nextProductId);
    setStatus(nextStatus);
    setExpiryDateFrom(nextExpiryFrom);
    setExpiryDateTo(nextExpiryTo);

    setAppliedBatchNo(nextBatchNo);
    setAppliedProductId(nextProductId);
    setAppliedStatus(nextStatus === '__ALL__' ? '' : nextStatus);
    setAppliedExpiryFrom(nextExpiryFrom);
    setAppliedExpiryTo(nextExpiryTo);
    setPage(1);
  }, [searchParams]);

  const load = useCallback(async () => {
    const params: Record<string, unknown> = { page, limit: 20 };
    if (appliedBatchNo) params.batchNo = appliedBatchNo;
    if (appliedProductId) params.productId = appliedProductId;
    if (appliedStatus) params.status = appliedStatus;
    if (appliedExpiryFrom) params.expiryDateFrom = appliedExpiryFrom;
    if (appliedExpiryTo) params.expiryDateTo = appliedExpiryTo;

    if (import.meta.env.DEV) {
      console.log('[BatchesPage] GET /batches params:', params);
    }
    try {
      setIsLoading(true);
      const res = await batchApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (import.meta.env.DEV) {
        console.error('[BatchesPage] API error:', { status: e?.response?.status, data: e?.response?.data, params });
      }
      setError(toVietnameseApiError(e, 'Không tải được lô/hạn dùng.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedBatchNo, appliedProductId, appliedStatus, appliedExpiryFrom, appliedExpiryTo]);

  useEffect(() => { void load(); }, [load]);

  const handleApply = () => {
    setAppliedBatchNo(batchNo);
    setAppliedProductId(productId);
    setAppliedStatus(status === '__ALL__' ? '' : status);
    setAppliedExpiryFrom(expiryDateFrom);
    setAppliedExpiryTo(expiryDateTo);
    setPage(1);
  };

  const handleReset = () => {
    setBatchNo(''); setProductId(''); setStatus('__ALL__'); setExpiryDateFrom(''); setExpiryDateTo('');
    setAppliedBatchNo(''); setAppliedProductId(''); setAppliedStatus(''); setAppliedExpiryFrom(''); setAppliedExpiryTo('');
    setPage(1);
  };

  const cols: AppTableColumn<BatchRow>[] = [
    { header: 'Mã lô', cell: (b) => b.batchNo || b.batchCode || b.id },
    { header: 'Sản phẩm', cell: (b) => b.productName || b.productId || '-' },
    { header: 'Số lượng', cell: (b) => b.quantity ?? '-' },
    { header: 'Ngày sản xuất', cell: (b) => b.manufactureDate ? new Date(b.manufactureDate).toLocaleDateString('vi-VN') : '-' },
    { header: 'Hạn dùng', cell: (b) => b.expiryDate ? new Date(b.expiryDate).toLocaleDateString('vi-VN') : '-' },
    {
      header: 'Hạn còn lại',
      cell: (b) => {
        const s = getExpiryStatus(b.expiryDate);
        return <AppBadge data-testid="batch-status-badge" className={s.cls}>{s.label}</AppBadge>;
      },
    },
    {
      header: 'Trạng thái lô',
      cell: (b) => {
        const cfg = b.status ? STATUS_BADGE[b.status] : undefined;
        if (!cfg) return <AppBadge className="bg-muted text-muted-foreground border-border">{b.status || '-'}</AppBadge>;
        return <AppBadge className={cfg.cls}>{cfg.label}</AppBadge>;
      },
    },
  ];

  return (
    <div data-testid="admin-batches-page" className="space-y-5">
      <AppPageHeader
        title="Lô / Hạn dùng"
        description="Theo dõi hạn sử dụng, thông tin lô hàng và cảnh báo hết hạn."
      />

      {/* Filter Panel */}
      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Bộ lọc</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <AppInput
              data-testid="batch-no-filter"
              label="Mã lô"
              placeholder="Nhập mã lô..."
              value={batchNo}
              onChange={(e) => setBatchNo(e.target.value)}
            />
            <AppInput
              data-testid="batch-product-filter"
              label="Mã sản phẩm"
              placeholder="Nhập product ID..."
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            />
            <AppSelect
              label="Trạng thái lô"
              options={STATUS_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
            <AppInput
              data-testid="batch-expiry-from-filter"
              label="Hạn dùng từ"
              type="date"
              value={expiryDateFrom}
              onChange={(e) => setExpiryDateFrom(e.target.value)}
            />
            <AppInput
              data-testid="batch-expiry-to-filter"
              label="Hạn dùng đến"
              type="date"
              value={expiryDateTo}
              onChange={(e) => setExpiryDateTo(e.target.value)}
            />
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
            <AppButton variant="ghost" size="sm" onClick={handleReset}>
              <X size={14} className="mr-1" />
              Đặt lại
            </AppButton>
            <AppButton size="sm" onClick={handleApply} disabled={isLoading}>
              Áp dụng
            </AppButton>
          </div>
        </div>
      </AppCard>

      {/* Content */}
      {isLoading && items.length === 0 ? (
        <AppCard noPadding>
          <LoadingState variant="table" className="p-6" />
        </AppCard>
      ) : error && items.length === 0 ? (
        <ErrorState title="Lô / Hạn dùng" message={error} retry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="Không có lô hàng" />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<BatchRow>
              tableTestId="admin-batch-table"
              columns={cols}
              data={items}
              rowKey={(b) => b.id}
            />
          </div>
          <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};

export default BatchesPage;
