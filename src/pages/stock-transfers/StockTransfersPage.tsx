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

const ALL = '__ALL__';

const STATUS_OPTIONS = [
  { label: 'Tat ca trang thai', value: ALL },
  { label: 'Ban nhap', value: 'DRAFT' },
  { label: 'Cho duyet', value: 'PENDING_APPROVAL' },
  { label: 'Da duyet', value: 'APPROVED' },
  { label: 'Dang van chuyen', value: 'SHIPPED' },
  { label: 'Da nhan', value: 'RECEIVED' },
  { label: 'Da huy', value: 'CANCELLED' },
];

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: 'Ban nhap', cls: 'bg-muted text-muted-foreground border-border' },
  PENDING_APPROVAL: { label: 'Cho duyet', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' },
  APPROVED: { label: 'Da duyet', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25' },
  SHIPPED: { label: 'Dang van chuyen', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25' },
  RECEIVED: { label: 'Da nhan', cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  CANCELLED: { label: 'Da huy', cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  if (!status) return <span className='text-muted-foreground'>-</span>;
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <AppBadge className='bg-muted text-muted-foreground border-border'>{status}</AppBadge>;
  return <AppBadge className={cfg.cls}>{cfg.label}</AppBadge>;
};

type FormItem = { productId: string; batchId: string; requestedQty: number };

const StockTransfersPage: React.FC = () => {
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
      setError(toVietnameseApiError(e, 'Khong tai duoc danh sach phieu chuyen kho.'));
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
    { header: 'So phieu', cell: (item) => item.transferNo || item.code || item.id.slice(0, 8) },
    { header: 'Tu kho', cell: (item) => item.fromWarehouseName || item.fromWarehouseId || '-' },
    { header: 'Den kho', cell: (item) => item.toWarehouseName || item.toWarehouseId || '-' },
    { header: 'Trang thai', cell: (item) => <StatusBadge status={item.status} /> },
    { header: 'Ngay tao', cell: (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-') },
    { header: 'Cap nhat', cell: (item) => (item.updatedAt ? new Date(item.updatedAt).toLocaleDateString('vi-VN') : '-') },
    { header: 'Chi tiet', cell: (item) => <Link className='underline' to={`/stock-transfers/${item.id}`}>Xem</Link> },
  ];

  return (
    <div data-testid='admin-stock-transfers-page' className='space-y-5'>
      <AppPageHeader title='Chuyen kho' description='Theo doi va quan ly cac lenh chuyen kho.' actions={<AppButton onClick={() => setCreateOpen(true)}>Tao phieu chuyen</AppButton>} />
      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'><SlidersHorizontal size={16} className='text-muted-foreground' /><span className='text-sm font-semibold text-foreground'>Bo loc</span></div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'>
            <AppInput label='Tim kiem' placeholder='Tim theo so phieu, kho...' value={search} onChange={(e) => setSearch(e.target.value)} />
            <AppInput label='So phieu chuyen' placeholder='Nhap ma phieu...' value={transferNo} onChange={(e) => setTransferNo(e.target.value)} />
            <AppSelect label='Trang thai' options={STATUS_OPTIONS} value={status} onValueChange={setStatus} />
            <AppInput label='Tu ngay' type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <AppInput label='Den ngay' type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton variant='ghost' size='sm' onClick={() => { setSearch(''); setTransferNo(''); setStatus(ALL); setDateFrom(''); setDateTo(''); setAppliedSearch(''); setAppliedTransferNo(''); setAppliedStatus(''); setAppliedDateFrom(''); setAppliedDateTo(''); setPage(1); }}><X size={14} className='mr-1' />Dat lai</AppButton>
            <AppButton size='sm' onClick={() => { setAppliedSearch(search); setAppliedTransferNo(transferNo); setAppliedStatus(status === ALL ? '' : status); setAppliedDateFrom(dateFrom); setAppliedDateTo(dateTo); setPage(1); }} disabled={isLoading}>Ap dung</AppButton>
          </div>
        </div>
      </AppCard>

      {isLoading && items.length === 0 ? <AppCard noPadding><LoadingState variant='table' className='p-6' /></AppCard> : error && items.length === 0 ? <ErrorState title='Chuyen kho' message={error} retry={load} /> : items.length === 0 ? <EmptyState title='Khong co lenh chuyen kho' description='Chua co du lieu theo bo loc hien tai.' /> : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'><AppTable<StockTransfer> tableTestId='admin-stock-transfer-table' columns={columns} data={items} rowKey={(item) => item.id} /></div>
          <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tao phieu chuyen kho</DialogTitle></DialogHeader>
          <div className='grid grid-cols-1 gap-3'>
            <AppSelect label='Kho xuat' value={form.fromWarehouseId} options={warehouseOptions.map((x) => ({ value: x.value, label: x.label }))} onValueChange={(v) => {
              const wh = warehouseOptions.find((x) => x.value === v);
              setForm((p) => ({ ...p, fromWarehouseId: v, fromBranchId: wh?.branchId || '', items: [{ productId: '', batchId: '', requestedQty: 1 }] }));
            }} />
            <AppSelect label='Kho nhan' value={form.toWarehouseId} options={warehouseOptions.filter((x) => x.value !== form.fromWarehouseId).map((x) => ({ value: x.value, label: x.label }))} onValueChange={(v) => {
              const wh = warehouseOptions.find((x) => x.value === v);
              setForm((p) => ({ ...p, toWarehouseId: v, toBranchId: wh?.branchId || '' }));
            }} />
            {form.items.map((item, idx) => (
              <div key={idx} className='grid grid-cols-12 gap-2 rounded border border-border p-2'>
                <div className='col-span-5'><AppSelect label='San pham' value={item.productId} options={productChoices} onValueChange={(v) => setForm((prev) => {
                  const next = [...prev.items];
                  next[idx] = { ...next[idx], productId: v, batchId: '' };
                  return { ...prev, items: next };
                })} /></div>
                <div className='col-span-4'><AppSelect label='Batch' value={item.batchId} options={batchChoicesForProduct(item.productId)} onValueChange={(v) => setForm((prev) => {
                  const next = [...prev.items];
                  next[idx] = { ...next[idx], batchId: v };
                  return { ...prev, items: next };
                })} /></div>
                <div className='col-span-3'><AppInput label='So luong' type='number' min={1} value={String(item.requestedQty)} onChange={(e) => setForm((prev) => {
                  const next = [...prev.items];
                  next[idx] = { ...next[idx], requestedQty: Number(e.target.value || 1) };
                  return { ...prev, items: next };
                })} /></div>
              </div>
            ))}
            <div className='flex gap-2'>
              <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: [...p.items, { productId: '', batchId: '', requestedQty: 1 }] }))}>+ Them dong</AppButton>
              {form.items.length > 1 && <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: p.items.slice(0, -1) }))}>- Xoa dong</AppButton>}
            </div>
          </div>
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setCreateOpen(false)}>Huy</AppButton>
            <AppButton loading={creating} onClick={async () => {
              if (!form.fromWarehouseId || !form.toWarehouseId || form.items.some((i) => !i.productId || !i.batchId || i.requestedQty <= 0)) {
                push('Vui long chon du kho va dong san pham.', 'error');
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
                push('Tao phieu chuyen kho thanh cong.', 'success');
                setCreateOpen(false);
                await load();
              } catch (e: any) {
                push(toVietnameseApiError(e, 'Tao phieu chuyen that bai.'), 'error');
              } finally {
                setCreating(false);
              }
            }}>Tao moi</AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StockTransfersPage;
