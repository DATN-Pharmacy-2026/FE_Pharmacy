import React, { useEffect, useState, useCallback } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { purchaseOrderApi } from '@services/operation/operation.api';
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
import type { PurchaseOrder } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';

const ALL = '__ALL__';

const STATUS_OPTIONS = [
  { label: 'Tất cả trạng thái', value: ALL },
  { label: 'Bản nháp', value: 'DRAFT' },
  { label: 'Chờ duyệt', value: 'PENDING_APPROVAL' },
  { label: 'Đã duyệt', value: 'APPROVED' },
  { label: 'Nhận một phần', value: 'PARTIALLY_RECEIVED' },
  { label: 'Đã nhận', value: 'RECEIVED' },
  { label: 'Đã huỷ', value: 'CANCELLED' },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: 'Bản nháp', cls: 'bg-muted text-muted-foreground border-border' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' },
  APPROVED: { label: 'Đã duyệt', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25' },
  PARTIALLY_RECEIVED: { label: 'Nhận một phần', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25' },
  RECEIVED: { label: 'Đã nhận', cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  CANCELLED: { label: 'Đã huỷ', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  if (!status) return <span className="text-muted-foreground">-</span>;
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <AppBadge className="bg-muted text-muted-foreground border-border">{status}</AppBadge>;
  return <AppBadge className={cfg.cls}>{cfg.label}</AppBadge>;
};

const formatCurrency = (amount?: number) =>
  amount != null ? amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }) : '-';

const PurchaseOrdersPage: React.FC = () => {
  const [items, setItems] = useState<PurchaseOrder[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  // Draft filter state
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(ALL);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Applied filter state
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');

  const load = useCallback(async () => {
    // Note: branchId & warehouseId are sent automatically as x-branch-id/x-warehouse-id headers by api-client
    const params: Record<string, unknown> = { page, limit };
    if (appliedSearch) params.search = appliedSearch;
    if (appliedStatus) params.status = appliedStatus;
    if (appliedDateFrom) params.dateFrom = appliedDateFrom;
    if (appliedDateTo) params.dateTo = appliedDateTo;

    if (import.meta.env.DEV) {
      console.log('[PurchaseOrdersPage] GET /purchase-orders params:', params);
    }

    try {
      setIsLoading(true);
      const res = await purchaseOrderApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (import.meta.env.DEV) {
        console.error('[PurchaseOrdersPage] API error:', {
          status: e?.response?.status,
          data: e?.response?.data,
          params,
        });
      }
      setError(toVietnameseApiError(e, 'Không tải được danh sách phiếu đề xuất mua.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedSearch, appliedStatus, appliedDateFrom, appliedDateTo]);

  useEffect(() => { void load(); }, [load]);

  const handleApply = () => {
    setAppliedSearch(search);
    setAppliedStatus(status === ALL ? '' : status);
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
    setPage(1);
  };

  const handleReset = () => {
    setSearch(''); setStatus(ALL); setDateFrom(''); setDateTo('');
    setAppliedSearch(''); setAppliedStatus(''); setAppliedDateFrom(''); setAppliedDateTo('');
    setPage(1);
  };

  const columns: AppTableColumn<PurchaseOrder>[] = [
    { header: 'Số phiếu', cell: (item) => item.poNo || item.code || item.id.slice(0, 8) },
    { header: 'Nhà cung cấp', cell: (item) => item.supplierName || item.supplierId || '-' },
    { header: 'Trạng thái', cell: (item) => <StatusBadge status={item.status} /> },
    { header: 'Tổng tiền', cell: (item) => formatCurrency(item.totalAmount) },
    { header: 'Ngày dự kiến', cell: (item) => item.expectedDate ? new Date(item.expectedDate).toLocaleDateString('vi-VN') : '-' },
    { header: 'Ngày tạo', cell: (item) => item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-' },
  ];

  return (
    <div data-testid="admin-purchase-requests-page" className="space-y-5">
      <AppPageHeader
        title="Phiếu đề xuất mua"
        description="Theo dõi và quản lý danh sách phiếu đề xuất mua hàng từ nhà cung cấp."
      />

      {/* Filter Panel */}
      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Bộ lọc</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AppInput
              data-testid="table-search-input"
              label="Tìm kiếm"
              placeholder="Tìm theo số phiếu, nhà cung cấp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <AppSelect
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
            <AppInput
              data-testid="po-date-from-filter"
              label="Từ ngày"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <AppInput
              data-testid="po-date-to-filter"
              label="Đến ngày"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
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
        <ErrorState title="Phiếu đề xuất mua" message={error} retry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="Không có phiếu đề xuất mua" description="Chưa có dữ liệu theo bộ lọc hiện tại." />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<PurchaseOrder>
              tableTestId="admin-purchase-request-table"
              columns={columns}
              data={items}
              rowKey={(item) => item.id}
            />
          </div>
          <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};

export default PurchaseOrdersPage;
