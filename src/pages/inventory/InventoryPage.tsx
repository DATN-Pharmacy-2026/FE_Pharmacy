import React, { useEffect, useState, useCallback } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { inventoryApi } from '@services/operation/operation.api';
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
import type { InventoryRow } from '@services/operation/operation.types';
import { useTranslation } from 'react-i18next';
import { toVietnameseApiError } from '@utils/api-error';

// API-supported sortBy enum values — Radix UI requires non-empty string values for SelectItem
const SORT_BY_DEFAULT = '__DEFAULT__';
const SORT_OPTIONS = [
  { label: 'Mặc định (mới nhất)', value: SORT_BY_DEFAULT },
  { label: 'Hạn dùng', value: 'expiryDate' },
  { label: 'Số lượng khả dụng', value: 'quantityAvailable' },
];

const getExpiryMeta = (expiryDate?: string): { label: string; tone: 'danger' | 'warning' | 'success' | 'neutral' } => {
  if (!expiryDate) return { label: 'Không rõ', tone: 'neutral' };
  const date = new Date(expiryDate);
  if (isNaN(date.getTime())) return { label: 'Không rõ', tone: 'neutral' };
  const diffDays = Math.floor((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: 'Hết hạn', tone: 'danger' };
  if (diffDays <= 15) return { label: 'Gần hết hạn', tone: 'danger' };
  if (diffDays <= 45) return { label: 'Sắp hết hạn', tone: 'warning' };
  return { label: 'Còn hạn', tone: 'success' };
};

const ExpiryBadge: React.FC<{ expiryDate?: string }> = ({ expiryDate }) => {
  const { label, tone } = getExpiryMeta(expiryDate);
  const cls =
    tone === 'danger' ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' :
    tone === 'warning' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' :
    tone === 'success' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' :
    'bg-muted text-muted-foreground border-border';
  return <AppBadge className={cls}>{label}</AppBadge>;
};

const InventoryPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);

  const [items, setItems] = useState<InventoryRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Draft filter state
  const [productId, setProductId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [sortBy, setSortBy] = useState(SORT_BY_DEFAULT);
  const [hasAvailable, setHasAvailable] = useState(false);

  // Applied filter state (only applied when user clicks "Áp dụng")
  const [appliedProductId, setAppliedProductId] = useState('');
  const [appliedBatchId, setAppliedBatchId] = useState('');
  const [appliedSortBy, setAppliedSortBy] = useState('');
  const [appliedHasAvailable, setAppliedHasAvailable] = useState(false);

  const load = useCallback(async () => {
    // Build only non-undefined params — don't duplicate branchId/warehouseId
    // as api-client already sends them via x-branch-id/x-warehouse-id headers
    const params: Record<string, unknown> = { page, limit: 20 };
    if (appliedProductId) params.productId = appliedProductId;
    if (appliedBatchId) params.batchId = appliedBatchId;
    if (appliedSortBy) params.sortBy = appliedSortBy;
    if (appliedHasAvailable) params.hasAvailableQuantity = true;

    if (import.meta.env.DEV) {
      console.log('[InventoryPage] GET /inventory params:', params);
    }

    try {
      setIsLoading(true);
      const res = await inventoryApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      if (import.meta.env.DEV) {
        console.error('[InventoryPage] Backend 500 response:', JSON.stringify({
          status: e?.response?.status,
          message: e?.response?.data?.message,
          error: e?.response?.data?.error,
          data: e?.response?.data,
          params,
        }, null, 2));
      }
      setError(toVietnameseApiError(e, t('admin:inventory.loadFailed')));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedProductId, appliedBatchId, appliedSortBy, appliedHasAvailable, t]);

  useEffect(() => { void load(); }, [load]);

  const handleApply = () => {
    setAppliedProductId(productId);
    setAppliedBatchId(batchId);
    // convert sentinel back to empty (meaning: no sortBy param)
    setAppliedSortBy(sortBy === SORT_BY_DEFAULT ? '' : sortBy);
    setAppliedHasAvailable(hasAvailable);
    setPage(1);
  };

  const handleReset = () => {
    setProductId(''); setBatchId(''); setSortBy(SORT_BY_DEFAULT); setHasAvailable(false);
    setAppliedProductId(''); setAppliedBatchId(''); setAppliedSortBy(''); setAppliedHasAvailable(false);
    setPage(1);
  };

  const cols: AppTableColumn<InventoryRow>[] = [
    { header: 'Sản phẩm', cell: (r) => r.productName || r.productId || '-' },
    { header: 'SKU', cell: (r) => r.sku || '-' },
    { header: 'Lô/Batch', cell: (r) => r.batchCode || r.batchNo || r.batchId || '-' },
    {
      header: 'Hạn dùng',
      cell: (r) => r.expiryDate ? new Date(r.expiryDate).toLocaleDateString('vi-VN') : '-',
    },
    { header: 'Trạng thái hạn', cell: (r) => <ExpiryBadge expiryDate={r.expiryDate} /> },
    { header: 'Tồn kho', cell: (r) => r.quantity },
    { header: 'Đặt giữ', cell: (r) => r.reservedQuantity ?? 0 },
    { header: 'Khả dụng', cell: (r) => r.availableQuantity ?? r.quantity },
  ];

  return (
    <div data-testid="admin-inventory-page" className="space-y-5">
      <AppPageHeader
        title={t('admin:inventory.title')}
        description={t('admin:inventory.description')}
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
              data-testid="inventory-product-filter"
              label="Mã sản phẩm (ID)"
              placeholder="Nhập product ID..."
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            />
            <AppInput
              data-testid="inventory-batch-filter"
              label="Mã lô hàng (ID)"
              placeholder="Nhập batch ID..."
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
            />
            <AppSelect
              label="Sắp xếp theo"
              options={SORT_OPTIONS}
              value={sortBy || SORT_BY_DEFAULT}
              onValueChange={setSortBy}
            />
            <div className="flex items-end pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  data-testid="inventory-available-filter"
                  type="checkbox"
                  className="h-4 w-4 rounded border-border"
                  checked={hasAvailable}
                  onChange={(e) => setHasAvailable(e.target.checked)}
                />
                Chỉ hàng còn tồn
              </label>
            </div>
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
        <ErrorState title={t('admin:inventory.title')} message={error} retry={load} />
      ) : items.length === 0 ? (
        <EmptyState title={t('admin:inventory.empty')} />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<InventoryRow>
              tableTestId="inventory-table"
              columns={cols}
              data={items}
              rowKey={(r) => r.id}
              rowTestId={() => 'inventory-row'}
            />
          </div>
          <AppPagination
            page={page}
            limit={20}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
