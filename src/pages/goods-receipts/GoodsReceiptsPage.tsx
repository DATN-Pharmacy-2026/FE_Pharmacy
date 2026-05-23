import React, { useEffect, useState, useCallback } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { goodsReceiptApi } from '@services/operation/operation.api';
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
import type { GoodsReceipt } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';

const ALL = '__ALL__';

const STATUS_OPTIONS = [
  { label: 'Tất cả trạng thái', value: ALL },
  { label: 'Bản nháp', value: 'DRAFT' },
  { label: 'Đã nhập kho', value: 'RECEIVED' },
  { label: 'Đã huỷ', value: 'CANCELLED' },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: 'Bản nháp', cls: 'bg-muted text-muted-foreground border-border' },
  RECEIVED: { label: 'Đã nhập kho', cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  CANCELLED: { label: 'Đã huỷ', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  if (!status) return <span className="text-muted-foreground">-</span>;
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <AppBadge className="bg-muted text-muted-foreground border-border">{status}</AppBadge>;
  return <AppBadge className={cfg.cls}>{cfg.label}</AppBadge>;
};

const GoodsReceiptsPage: React.FC = () => {
  const [items, setItems] = useState<GoodsReceipt[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  // Draft filter state
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(ALL);
  const [receiptNo, setReceiptNo] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Applied filter state
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedReceiptNo, setAppliedReceiptNo] = useState('');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');

  const load = useCallback(async () => {
    // branchId & warehouseId are sent via x-branch-id/x-warehouse-id headers by api-client
    const params: Record<string, unknown> = { page, limit };
    if (appliedSearch) params.search = appliedSearch;
    if (appliedReceiptNo) params.receiptNo = appliedReceiptNo;
    if (appliedStatus) params.status = appliedStatus;
    if (appliedDateFrom) params.dateFrom = appliedDateFrom;
    if (appliedDateTo) params.dateTo = appliedDateTo;

    if (import.meta.env.DEV) {
      console.log('[GoodsReceiptsPage] GET /goods-receipts params:', params);
    }
    try {
      setIsLoading(true);
      const res = await goodsReceiptApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (import.meta.env.DEV) {
        console.error('[GoodsReceiptsPage] API error:', { status: e?.response?.status, data: e?.response?.data, params });
      }
      setError(toVietnameseApiError(e, 'Không tải được danh sách phiếu nhập kho.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedSearch, appliedReceiptNo, appliedStatus, appliedDateFrom, appliedDateTo]);

  useEffect(() => { void load(); }, [load]);

  const handleApply = () => {
    setAppliedSearch(search);
    setAppliedReceiptNo(receiptNo);
    setAppliedStatus(status === ALL ? '' : status);
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
    setPage(1);
  };

  const handleReset = () => {
    setSearch(''); setReceiptNo(''); setStatus(ALL); setDateFrom(''); setDateTo('');
    setAppliedSearch(''); setAppliedReceiptNo(''); setAppliedStatus(''); setAppliedDateFrom(''); setAppliedDateTo('');
    setPage(1);
  };

  const columns: AppTableColumn<GoodsReceipt>[] = [
    { header: 'Số phiếu', cell: (item) => item.receiptNo || item.code || item.id.slice(0, 8) },
    { header: 'PO liên kết', cell: (item) => item.purchaseOrderId ? item.purchaseOrderId.slice(0, 8) : '-' },
    { header: 'Nhà cung cấp', cell: (item) => item.supplierName || item.supplierId || '-' },
    { header: 'Trạng thái', cell: (item) => <StatusBadge status={item.status} /> },
    { header: 'Ngày nhận', cell: (item) => item.receivedAt ? new Date(item.receivedAt).toLocaleDateString('vi-VN') : '-' },
    { header: 'Ngày tạo', cell: (item) => item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-' },
    { header: 'Ghi chú', cell: (item) => item.note || '-' },
  ];

  return (
    <div data-testid="admin-goods-receipts-page" className="space-y-5">
      <AppPageHeader
        title="Phiếu nhập kho"
        description="Theo dõi và quản lý danh sách phiếu nhập kho từ nhà cung cấp."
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
              data-testid="table-search-input"
              label="Tìm kiếm"
              placeholder="Tìm theo số phiếu, nhà cung cấp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <AppInput
              data-testid="gr-receipt-no-filter"
              label="Số phiếu nhập"
              placeholder="Nhập mã phiếu..."
              value={receiptNo}
              onChange={(e) => setReceiptNo(e.target.value)}
            />
            <AppSelect
              label="Trạng thái"
              options={STATUS_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
            <AppInput
              data-testid="gr-date-from-filter"
              label="Từ ngày"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <AppInput
              data-testid="gr-date-to-filter"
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
        <ErrorState title="Phiếu nhập kho" message={error} retry={load} />
      ) : items.length === 0 ? (
        <EmptyState title="Không có phiếu nhập kho" description="Chưa có dữ liệu theo bộ lọc hiện tại." />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<GoodsReceipt>
              tableTestId="admin-goods-receipt-table"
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

export default GoodsReceiptsPage;
