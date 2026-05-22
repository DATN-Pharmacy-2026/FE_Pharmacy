import React, { useEffect, useState } from 'react';
import { inventoryApi } from '@services/operation/operation.api';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppTable,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import type { InventoryRow } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { useTranslation } from 'react-i18next';

type ExpiryTone = 'danger' | 'warning' | 'success' | 'neutral';

const toRecord = (row: InventoryRow): Record<string, unknown> => row as unknown as Record<string, unknown>;

const readText = (row: InventoryRow, keys: string[]): string => {
  const record = toRecord(row);
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return '-';
};

const readDate = (row: InventoryRow, keys: string[]): Date | null => {
  const text = readText(row, keys);
  if (text === '-') return null;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return null;
  return date;
};

const getExpiryMeta = (row: InventoryRow): { label: string; tone: ExpiryTone } => {
  const expiry = readDate(row, ['expiryDate', 'expiredAt', 'expirationDate', 'expDate']);
  if (!expiry) return { label: 'Khong ro', tone: 'neutral' };

  const now = new Date();
  const diffDays = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { label: 'Het han', tone: 'danger' };
  if (diffDays <= 15) return { label: 'Gan het han', tone: 'danger' };
  if (diffDays <= 45) return { label: 'Sap het han', tone: 'warning' };
  return { label: 'Con han', tone: 'success' };
};

const ExpiryBadge: React.FC<{ row: InventoryRow }> = ({ row }) => {
  const meta = getExpiryMeta(row);
  if (meta.tone === 'danger') {
    return <AppBadge className="bg-red-100 text-red-700 border-red-200">{meta.label}</AppBadge>;
  }
  if (meta.tone === 'warning') {
    return <AppBadge className="bg-amber-100 text-amber-700 border-amber-200">{meta.label}</AppBadge>;
  }
  if (meta.tone === 'success') {
    return <AppBadge className="bg-green-100 text-green-700 border-green-200">{meta.label}</AppBadge>;
  }
  return <AppBadge className="bg-slate-100 text-slate-600 border-slate-200">{meta.label}</AppBadge>;
};

const InventoryPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [items, setItems] = useState<InventoryRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [lowStock, setLowStock] = useState(false);

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await inventoryApi.list({
        page,
        limit: 20,
        q: q || undefined,
        branchId: selectedBranchId || undefined,
        warehouseId: selectedWarehouseId || undefined,
        lowStock: lowStock || undefined,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('admin:inventory.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, selectedBranchId, selectedWarehouseId, lowStock]);

  const cols: AppTableColumn<InventoryRow>[] = [
    { header: 'San pham', cell: (r) => r.productName || r.productId || '-' },
    { header: 'SKU', cell: (r) => r.sku || '-' },
    { header: 'Batch', cell: (r) => readText(r, ['batchCode', 'batchNo', 'batchId']) },
    { header: 'Lot', cell: (r) => readText(r, ['lotNumber', 'lotCode', 'lot']) },
    {
      header: 'Expiry',
      cell: (r) => {
        const text = readText(r, ['expiryDate', 'expiredAt', 'expirationDate', 'expDate']);
        if (text === '-') return '-';
        const date = new Date(text);
        if (Number.isNaN(date.getTime())) return text;
        return date.toLocaleDateString('vi-VN');
      },
    },
    { header: 'Han dung', cell: (r) => <ExpiryBadge row={r} /> },
    { header: 'So luong', cell: (r) => r.quantity },
    { header: 'Reserved', cell: (r) => r.reservedQuantity ?? 0 },
    { header: 'Available', cell: (r) => r.availableQuantity ?? r.quantity },
  ];

  if (isLoading) return <LoadingState variant="table" />;
  if (error) return <ErrorState title={t('admin:inventory.title')} message={error} retry={load} />;

  return (
    <div data-testid="admin-inventory-page" className="space-y-4">
      <AppPageHeader title={t('admin:inventory.title')} description={t('admin:inventory.description')} />

      <AppCard className="p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <AppInput
            data-testid="table-search-input"
            className="md:col-span-2"
            placeholder="Tim theo ten/SKU"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <AppInput data-testid="inventory-branch-filter" value={selectedBranchId || ''} readOnly placeholder={t('admin:warehouses.branchContext')} />
          <AppInput data-testid="inventory-warehouse-filter" value={selectedWarehouseId || ''} readOnly placeholder={t('admin:warehouses.warehouseContext')} />
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-[#334155]">
            <input
              data-testid="inventory-low-stock-filter"
              type="checkbox"
              checked={lowStock}
              onChange={(e) => {
                setLowStock(e.target.checked);
                setPage(1);
              }}
            />
            Chi hien thi sap het/het hang
          </label>
          <AppButton size="sm" onClick={() => void load()}>
            {t('common:actions.confirm')}
          </AppButton>
        </div>
      </AppCard>

      {items.length === 0 ? (
        <EmptyState title={t('admin:inventory.empty')} />
      ) : (
        <>
          <AppTable<InventoryRow> tableTestId="inventory-table" columns={cols} data={items} rowKey={(r) => r.id} rowTestId={() => 'inventory-row'} />
          <AppCard noPadding>
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          </AppCard>
        </>
      )}
    </div>
  );
};

export default InventoryPage;
