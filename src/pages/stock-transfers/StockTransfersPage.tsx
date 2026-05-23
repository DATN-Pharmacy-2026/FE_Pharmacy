import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { inventoryApi, stockTransferApi, warehouseApi } from '@services/operation/operation.api';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { StockTransfer } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';
import { useToast } from '@stores/toast.store';
import { useTranslation } from 'react-i18next';

const ALL = '__ALL__';

const STATUS_BADGE: Record<string, { cls: string }> = {
  DRAFT: { cls: 'bg-muted text-muted-foreground border-border' },
  PENDING_APPROVAL: { cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' },
  APPROVED: { cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25' },
  SHIPPED: { cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25' },
  RECEIVED: { cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  CANCELLED: { cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const StatusBadge: React.FC<{ status?: string; labelResolver: (status: string) => string }> = ({ status, labelResolver }) => {
  if (!status) return <span className='text-muted-foreground'>-</span>;
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <AppBadge className='bg-muted text-muted-foreground border-border'>{status}</AppBadge>;
  return <AppBadge className={cfg.cls}>{labelResolver(status)}</AppBadge>;
};

type FormItem = { productId: string; batchId: string; requestedQty: number };

const StockTransfersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const statusLabelMap: Record<string, string> = {
    DRAFT: t('admin:stockTransfers.statuses.draft', { defaultValue: 'Bản nháp' }),
    PENDING_APPROVAL: t('admin:stockTransfers.statuses.pendingApproval', { defaultValue: 'Chờ duyệt' }),
    APPROVED: t('admin:stockTransfers.statuses.approved', { defaultValue: 'Đã duyệt' }),
    SHIPPED: t('admin:stockTransfers.statuses.shipped', { defaultValue: 'Đang vận chuyển' }),
    RECEIVED: t('admin:stockTransfers.statuses.received', { defaultValue: 'Đã nhận' }),
    CANCELLED: t('admin:stockTransfers.statuses.cancelled', { defaultValue: 'Đã hủy' }),
  };
  const statusOptions = [
    { label: t('admin:stockTransfers.filters.allStatuses', { defaultValue: 'Tất cả trạng thái' }), value: ALL },
    { label: statusLabelMap.DRAFT, value: 'DRAFT' },
    { label: statusLabelMap.PENDING_APPROVAL, value: 'PENDING_APPROVAL' },
    { label: statusLabelMap.APPROVED, value: 'APPROVED' },
    { label: statusLabelMap.SHIPPED, value: 'SHIPPED' },
    { label: statusLabelMap.RECEIVED, value: 'RECEIVED' },
    { label: statusLabelMap.CANCELLED, value: 'CANCELLED' },
  ];
  const getStatusLabel = (value?: string) => {
    if (!value) return '-';
    return statusLabelMap[value] ?? value;
  };
  const { push } = useToast();
  const [items, setItems] = useState<StockTransfer[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(ALL);
  const [transferNo, setTransferNo] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedTransferNo, setAppliedTransferNo] = useState('');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [warehouseOptions, setWarehouseOptions] = useState<Array<{ value: string; label: string; branchId?: string }>>([]);
  const [inventoryOptions, setInventoryOptions] = useState<Array<{ productId: string; productLabel: string; batchId: string; batchLabel: string; maxQty: number }>>([]);
  const [form, setForm] = useState({ fromWarehouseId: '', toWarehouseId: '', fromBranchId: '', toBranchId: '', items: [{ productId: '', batchId: '', requestedQty: 1 }] as FormItem[] });

  const load = useCallback(async () => {
    const params: Record<string, unknown> = { page, limit };
    if (appliedSearch) params.search = appliedSearch;
    if (appliedTransferNo) params.transferNo = appliedTransferNo;
    if (appliedStatus) params.status = appliedStatus;
    if (appliedDateFrom) params.dateFrom = appliedDateFrom;
    if (appliedDateTo) params.dateTo = appliedDateTo;

    try {
      setIsLoading(true);
      const res = await stockTransferApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, t('admin:stockTransfers.loadFailed')));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedSearch, appliedTransferNo, appliedStatus, appliedDateFrom, appliedDateTo]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const loadWarehouses = async () => {
      try {
        const res = await warehouseApi.list({ page: 1, limit: 100 });
        setWarehouseOptions((res.items || []).map((w) => ({ value: w.id, label: w.name || w.code || w.id, branchId: w.branchId })));
      } catch {
        // ignore
      }
    };
    void loadWarehouses();
  }, []);

  useEffect(() => {
    const loadSourceInventory = async () => {
      if (!form.fromWarehouseId) {
        setInventoryOptions([]);
        return;
      }
      try {
        const res = await inventoryApi.list({ page: 1, limit: 100, warehouseId: form.fromWarehouseId });
        const mapped = (res.items || [])
          .filter((row) => Number(row.availableQuantity ?? row.quantity ?? 0) > 0)
          .map((row) => ({
            productId: row.productId || '',
            productLabel: row.productName || row.sku || row.productId || '-',
            batchId: row.batchId || '',
            batchLabel: row.batchCode || row.batchNo || row.lotNumber || row.batchId || '-',
            maxQty: Number(row.availableQuantity ?? row.quantity ?? 0),
          }))
          .filter((x) => x.productId && x.batchId);
        setInventoryOptions(mapped);
      } catch {
        setInventoryOptions([]);
      }
    };
    void loadSourceInventory();
  }, [form.fromWarehouseId]);

  const productChoices = useMemo(() => {
    const map = new Map<string, string>();
    inventoryOptions.forEach((x) => {
      if (!map.has(x.productId)) map.set(x.productId, x.productLabel);
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [inventoryOptions]);

  const batchChoicesForProduct = (productId: string) =>
    inventoryOptions
      .filter((x) => x.productId === productId)
      .map((x) => ({ value: x.batchId, label: `${x.batchLabel} (con ${x.maxQty})` }));

  const columns: AppTableColumn<StockTransfer>[] = [
    { header: t('admin:stockTransfers.columns.transferNo', { defaultValue: 'Số phiếu' }), cell: (item) => item.transferNo || item.code || item.id.slice(0, 8) },
    { header: t('admin:stockTransfers.columns.fromWarehouse', { defaultValue: 'Từ kho' }), cell: (item) => item.fromWarehouseName || item.fromWarehouseId || '-' },
    { header: t('admin:stockTransfers.columns.toWarehouse', { defaultValue: 'Đến kho' }), cell: (item) => item.toWarehouseName || item.toWarehouseId || '-' },
    { header: t('common:labels.status'), cell: (item) => <StatusBadge status={item.status} labelResolver={getStatusLabel} /> },
    { header: t('common:labels.created'), cell: (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-') },
    { header: t('common:labels.updated'), cell: (item) => (item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('vi-VN') : '-') },
    { header: t('admin:stockTransfers.columns.detail', { defaultValue: 'Chi tiết' }), cell: (item) => <Link className='underline' to={`/stock-transfers/${item.id}`}>{t('common:actions.view')}</Link> },
  ];

  return (
    <div data-testid='admin-stock-transfers-page' className='space-y-5'>
      <AppPageHeader
        title={t('admin:stockTransfers.title')}
        description={t('admin:stockTransfers.description', { defaultValue: 'Theo dõi và quản lý phiếu chuyển kho.' })}
        actions={<AppButton onClick={() => setCreateOpen(true)}>{t('admin:stockTransfers.create', { defaultValue: 'Tạo phiếu chuyển kho' })}</AppButton>}
      />
      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'><SlidersHorizontal size={16} className='text-muted-foreground' /><span className='text-sm font-semibold text-foreground'>{t('admin:stockTransfers.filterTitle', { defaultValue: 'Bộ lọc' })}</span></div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'>
            <AppInput label={t('common:actions.search')} placeholder={t('admin:stockTransfers.searchPlaceholder', { defaultValue: 'Tìm theo số phiếu, kho...' })} value={search} onChange={(e) => setSearch(e.target.value)} />
            <AppInput label={t('admin:stockTransfers.transferNo', { defaultValue: 'Số phiếu chuyển' })} placeholder={t('admin:stockTransfers.transferNoPlaceholder', { defaultValue: 'Nhập mã phiếu...' })} value={transferNo} onChange={(e) => setTransferNo(e.target.value)} />
            <AppSelect label={t('common:labels.status')} options={statusOptions} value={status} onValueChange={setStatus} />
            <AppInput label={t('admin:stockTransfers.filters.fromDate', { defaultValue: 'Từ ngày' })} type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <AppInput label={t('admin:stockTransfers.filters.toDate', { defaultValue: 'Đến ngày' })} type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton variant='outline' size='sm' onClick={() => { setSearch(''); setTransferNo(''); setStatus(ALL); setDateFrom(''); setDateTo(''); setAppliedSearch(''); setAppliedTransferNo(''); setAppliedStatus(''); setAppliedDateFrom(''); setAppliedDateTo(''); setPage(1); }}><X size={14} className='mr-1' />{t('common:actions.reset')}</AppButton>
            <AppButton size='sm' onClick={() => { setAppliedSearch(search); setAppliedTransferNo(transferNo); setAppliedStatus(status === ALL ? '' : status); setAppliedDateFrom(dateFrom); setAppliedDateTo(dateTo); setPage(1); }} disabled={isLoading}>{t('common:actions.confirm')}</AppButton>
          </div>
        </div>
      </AppCard>

      {isLoading && items.length === 0 ? <AppCard noPadding><LoadingState variant='table' className='p-6' /></AppCard> : error && items.length === 0 ? <ErrorState title={t('admin:stockTransfers.title')} message={error} retry={load} /> : items.length === 0 ? <EmptyState title={t('admin:stockTransfers.empty')} description={t('common:states.emptyFiltered')} /> : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'><AppTable<StockTransfer> tableTestId='admin-stock-transfer-table' columns={columns} data={items} rowKey={(item) => item.id} /></div>
          <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('admin:stockTransfers.actions.createTitle', { defaultValue: 'Tạo phiếu chuyển kho' })}</DialogTitle></DialogHeader>
          <div className='grid grid-cols-1 gap-3'>
            <AppSelect label={t('admin:stockTransfers.form.fromWarehouse', { defaultValue: 'Kho xuất' })} placeholder={t('common:actions.selectWarehouse')} value={form.fromWarehouseId} options={warehouseOptions.map((x) => ({ value: x.value, label: x.label }))} onValueChange={(v) => {
              const wh = warehouseOptions.find((x) => x.value === v);
              setForm((p) => ({ ...p, fromWarehouseId: v, fromBranchId: wh?.branchId || '', items: [{ productId: '', batchId: '', requestedQty: 1 }] }));
            }} />
            <AppSelect label={t('admin:stockTransfers.form.toWarehouse', { defaultValue: 'Kho nhận' })} placeholder={t('common:actions.selectWarehouse')} value={form.toWarehouseId} options={warehouseOptions.filter((x) => x.value !== form.fromWarehouseId).map((x) => ({ value: x.value, label: x.label }))} onValueChange={(v) => {
              const wh = warehouseOptions.find((x) => x.value === v);
              setForm((p) => ({ ...p, toWarehouseId: v, toBranchId: wh?.branchId || '' }));
            }} />
            {form.items.map((item, idx) => (
              <div key={idx} className='grid grid-cols-12 gap-2 rounded border border-border p-2'>
                <div className='col-span-5'><AppSelect label={t('admin:stockTransfers.form.product', { defaultValue: 'Sản phẩm' })} placeholder={t('common:actions.select')} value={item.productId} options={productChoices} onValueChange={(v) => setForm((prev) => {
                  const next = [...prev.items];
                  next[idx] = { ...next[idx], productId: v, batchId: '' };
                  return { ...prev, items: next };
                })} /></div>
                <div className='col-span-4'><AppSelect label={t('admin:stockTransfers.form.batch', { defaultValue: 'Lô' })} placeholder={t('common:actions.select')} value={item.batchId} options={batchChoicesForProduct(item.productId)} onValueChange={(v) => setForm((prev) => {
                  const next = [...prev.items];
                  next[idx] = { ...next[idx], batchId: v };
                  return { ...prev, items: next };
                })} /></div>
                <div className='col-span-3'><AppInput label={t('admin:stockTransfers.form.quantity', { defaultValue: 'Số lượng' })} type='number' min={1} value={String(item.requestedQty)} onChange={(e) => setForm((prev) => {
                  const next = [...prev.items];
                  next[idx] = { ...next[idx], requestedQty: Number(e.target.value || 1) };
                  return { ...prev, items: next };
                })} /></div>
              </div>
            ))}
            <div className='flex gap-2'>
              <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: [...p.items, { productId: '', batchId: '', requestedQty: 1 }] }))}>+ {t('admin:stockTransfers.actions.addRow', { defaultValue: 'Thêm dòng' })}</AppButton>
              {form.items.length > 1 && <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: p.items.slice(0, -1) }))}>- {t('admin:stockTransfers.actions.removeRow', { defaultValue: 'Xóa dòng' })}</AppButton>}
            </div>
          </div>
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setCreateOpen(false)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={creating} onClick={async () => {
              if (!form.fromWarehouseId || !form.toWarehouseId || form.items.some((i) => !i.productId || !i.batchId || i.requestedQty <= 0)) {
                push(t('admin:stockTransfers.messages.invalidForm', { defaultValue: 'Vui lòng chọn đủ kho và dòng sản phẩm.' }), 'error');
                return;
              }
              try {
                setCreating(true);
                await stockTransferApi.create({
                  fromWarehouseId: form.fromWarehouseId,
                  toWarehouseId: form.toWarehouseId,
                  fromBranchId: form.fromBranchId || undefined,
                  toBranchId: form.toBranchId || undefined,
                  items: form.items,
                });
                push(t('admin:stockTransfers.messages.createSuccess', { defaultValue: 'Tạo phiếu chuyển kho thành công.' }), 'success');
                setCreateOpen(false);
                await load();
              } catch (e: any) {
                push(toVietnameseApiError(e, t('admin:stockTransfers.messages.createFailed', { defaultValue: 'Tạo phiếu chuyển kho thất bại.' })), 'error');
              } finally {
                setCreating(false);
              }
            }}>{t('common:actions.create')}</AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockTransfersPage;
