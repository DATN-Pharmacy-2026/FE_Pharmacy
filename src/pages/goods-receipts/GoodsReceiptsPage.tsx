import React, { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { branchApi, goodsReceiptApi, purchaseOrderApi, warehouseApi } from '@services/operation/operation.api';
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
import type { GoodsReceipt } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';
import { catalogService } from '@services/catalog/catalog.service';
import { useToast } from '@stores/toast.store';
import { useTranslation } from 'react-i18next';

const ALL = '__ALL__';

const STATUS_BADGE: Record<string, { cls: string }> = {
  DRAFT: { cls: 'bg-muted text-muted-foreground border-border' },
  RECEIVED: { cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  CANCELLED: { cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const StatusBadge: React.FC<{ status?: string; labelResolver: (status: string) => string }> = ({ status, labelResolver }) => {
  if (!status) return <span className='text-muted-foreground'>-</span>;
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <AppBadge className='bg-muted text-muted-foreground border-border'>{status}</AppBadge>;
  return <AppBadge className={cfg.cls}>{labelResolver(status)}</AppBadge>;
};

type FormItem = { productId: string; batchNo: string; expiryDate: string; manufactureDate: string; quantity: number; unitCost: number };
const formatSupplierLabel = (supplierId?: string, supplierName?: string) => {
  if (supplierName && supplierName.trim()) return supplierName.trim();
  if (!supplierId) return '';
  return `NCC ${supplierId.slice(0, 8)}`;
};

const GoodsReceiptsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const statusLabelMap: Record<string, string> = {
    DRAFT: t('admin:goodsReceipts.statuses.draft', { defaultValue: 'Bản nháp' }),
    RECEIVED: t('admin:goodsReceipts.statuses.received', { defaultValue: 'Đã nhập kho' }),
    CANCELLED: t('admin:goodsReceipts.statuses.cancelled', { defaultValue: 'Đã hủy' }),
  };
  const getStatusLabel = (value?: string) => {
    if (!value) return '-';
    return statusLabelMap[value] ?? value;
  };
  const statusOptions = [
    { label: t('admin:goodsReceipts.filters.allStatuses', { defaultValue: 'Tất cả trạng thái' }), value: ALL },
    { label: t('admin:goodsReceipts.statuses.draft', { defaultValue: 'Bản nháp' }), value: 'DRAFT' },
    { label: t('admin:goodsReceipts.statuses.received', { defaultValue: 'Đã nhập kho' }), value: 'RECEIVED' },
    { label: t('admin:goodsReceipts.statuses.cancelled', { defaultValue: 'Đã hủy' }), value: 'CANCELLED' },
  ];
  const { push } = useToast();
  const [items, setItems] = useState<GoodsReceipt[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(ALL);
  const [receiptNo, setReceiptNo] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedReceiptNo, setAppliedReceiptNo] = useState('');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [poOptions, setPoOptions] = useState<Array<{ value: string; label: string; supplierId?: string; supplierName?: string }>>([]);
  const [supplierOptions, setSupplierOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [branchOptions, setBranchOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [productOptions, setProductOptions] = useState<Array<{ value: string; label: string; sku?: string }>>([]);
  const [form, setForm] = useState({ purchaseOrderId: '', supplierId: '', warehouseId: '', branchId: '', receivedAt: '', note: '', items: [{ productId: '', batchNo: '', expiryDate: '', manufactureDate: '', quantity: 1, unitCost: 0 }] as FormItem[] });

  const load = useCallback(async () => {
    const params: Record<string, unknown> = { page, limit };
    if (appliedSearch) params.search = appliedSearch;
    if (appliedReceiptNo) params.receiptNo = appliedReceiptNo;
    if (appliedStatus) params.status = appliedStatus;
    if (appliedDateFrom) params.dateFrom = appliedDateFrom;
    if (appliedDateTo) params.dateTo = appliedDateTo;

    try {
      setIsLoading(true);
      const res = await goodsReceiptApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, t('admin:goodsReceipts.loadFailed')));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedSearch, appliedReceiptNo, appliedStatus, appliedDateFrom, appliedDateTo]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [poRes, grRes, whRes, brRes, prRes] = await Promise.all([
          purchaseOrderApi.list({ page: 1, limit: 100 }),
          goodsReceiptApi.list({ page: 1, limit: 100 }),
          warehouseApi.list({ page: 1, limit: 100 }),
          branchApi.list({ page: 1, limit: 100 }),
          catalogService.getProducts({ page: 1, limit: 100, status: 'ACTIVE' }),
        ]);
        const supplierMap = new Map<string, string>();
        (poRes.items || []).forEach((po) => {
          if (po.supplierId) supplierMap.set(po.supplierId, formatSupplierLabel(po.supplierId, po.supplierName));
        });
        (grRes.items || []).forEach((gr) => {
          if (gr.supplierId && !supplierMap.has(gr.supplierId)) {
            supplierMap.set(gr.supplierId, formatSupplierLabel(gr.supplierId, gr.supplierName));
          }
        });
        setSupplierOptions(Array.from(supplierMap.entries()).map(([value, label]) => ({ value, label })));
        setPoOptions((poRes.items || []).map((po) => ({
          value: po.id,
          label: po.poNo || po.code || po.id,
          supplierId: po.supplierId || undefined,
          supplierName: formatSupplierLabel(po.supplierId, po.supplierName) || undefined,
        })));
        setWarehouseOptions((whRes.items || []).map((w) => ({ value: w.id, label: w.name || w.code || w.id })));
        setBranchOptions((brRes.items || []).map((b) => ({ value: b.id, label: b.name || b.code || b.id })));
        setProductOptions((prRes.items || []).map((p) => ({ value: p.id, label: p.name, sku: p.sku })));
      } catch {
        // ignore
      }
    };
    void loadRefs();
  }, []);

  const updateStatus = async (receipt: GoodsReceipt, nextStatus: string, confirmMessage: string) => {
    if (!receipt.id) return;
    if (!window.confirm(confirmMessage)) return;
    try {
      setActioningId(receipt.id);
      await goodsReceiptApi.updateStatus(receipt.id, { status: nextStatus });
      push(t('admin:goodsReceipts.messages.updateStatusSuccess', { defaultValue: 'Cập nhật trạng thái phiếu nhập thành công.' }), 'success');
      await load();
    } catch (e: any) {
      push(toVietnameseApiError(e, t('admin:goodsReceipts.messages.updateStatusFailed', { defaultValue: 'Cập nhật trạng thái phiếu nhập thất bại.' })), 'error');
    } finally {
      setActioningId(null);
    }
  };

  const cancelReceipt = async (receipt: GoodsReceipt) => {
    if (!receipt.id) return;
    if (!window.confirm(t('admin:goodsReceipts.messages.confirmCancel', { defaultValue: 'Xác nhận hủy phiếu nhập kho này?' }))) return;
    try {
      setActioningId(receipt.id);
      await goodsReceiptApi.remove(receipt.id);
      push(t('admin:goodsReceipts.messages.cancelSuccess', { defaultValue: 'Đã hủy phiếu nhập kho.' }), 'success');
      await load();
    } catch (e: any) {
      push(toVietnameseApiError(e, t('admin:goodsReceipts.messages.cancelFailed', { defaultValue: 'Hủy phiếu nhập kho thất bại.' })), 'error');
    } finally {
      setActioningId(null);
    }
  };

  const columns: AppTableColumn<GoodsReceipt>[] = [
    { header: t('admin:goodsReceipts.columns.receiptNo', { defaultValue: 'Số phiếu' }), cell: (item) => item.receiptNo || item.code || item.id.slice(0, 8) },
    { header: t('admin:goodsReceipts.columns.purchaseOrder', { defaultValue: 'PO liên kết' }), cell: (item) => (item.purchaseOrderId ? item.purchaseOrderId.slice(0, 8) : '-') },
    { header: t('admin:goodsReceipts.columns.supplier', { defaultValue: 'Nhà cung cấp' }), cell: (item) => formatSupplierLabel(item.supplierId, item.supplierName) || '-' },
    { header: t('common:labels.status'), cell: (item) => <StatusBadge status={item.status} labelResolver={getStatusLabel} /> },
    { header: t('admin:goodsReceipts.columns.receivedDate', { defaultValue: 'Ngày nhận' }), cell: (item) => (item.receivedAt ? new Date(item.receivedAt).toLocaleDateString('vi-VN') : '-') },
    { header: t('common:labels.created'), cell: (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-') },
    { header: t('admin:goodsReceipts.columns.note', { defaultValue: 'Ghi chú' }), cell: (item) => item.note || '-' },
    {
      header: t('common:labels.actions'),
      cell: (item) => {
        const busy = actioningId === item.id;
        if (item.status === 'DRAFT') {
          return (
            <div className='flex items-center gap-2'>
              <AppButton size='sm' disabled={busy} onClick={() => void updateStatus(item, 'RECEIVED', t('admin:goodsReceipts.messages.confirmReceive', { defaultValue: 'Xác nhận nhập kho phiếu này?' }))}>
                {t('admin:goodsReceipts.actions.receive', { defaultValue: 'Nhập kho' })}
              </AppButton>
              <AppButton size='sm' variant='ghost' disabled={busy} onClick={() => void cancelReceipt(item)}>
                {t('admin:goodsReceipts.actions.cancelReceipt', { defaultValue: 'Hủy phiếu' })}
              </AppButton>
            </div>
          );
        }
        return <span className='text-muted-foreground'>-</span>;
      },
    },
    { header: t('admin:goodsReceipts.columns.detail', { defaultValue: 'Chi tiết' }), cell: (item) => <Link className='underline' to={`/goods-receipts/${item.id}`}>{t('common:actions.view')}</Link> },
  ];

  return (
    <div data-testid='admin-goods-receipts-page' className='space-y-5'>
      <AppPageHeader
        title={t('admin:goodsReceipts.title')}
        description={t('admin:goodsReceipts.description', { defaultValue: 'Track and manage goods receipt notes.' })}
        actions={<AppButton onClick={() => setCreateOpen(true)}>{t('admin:goodsReceipts.create', { defaultValue: 'Create goods receipt' })}</AppButton>}
      />
      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'><SlidersHorizontal size={16} className='text-muted-foreground' /><span className='text-sm font-semibold text-foreground'>{t('admin:goodsReceipts.filterTitle', { defaultValue: 'Bộ lọc' })}</span></div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'>
            <AppInput label={t('common:actions.search')} placeholder={t('admin:goodsReceipts.searchPlaceholder', { defaultValue: 'Tìm theo số phiếu...' })} value={search} onChange={(e) => setSearch(e.target.value)} />
            <AppInput label={t('admin:goodsReceipts.receiptNo', { defaultValue: 'Số phiếu nhập' })} placeholder={t('admin:goodsReceipts.receiptNoPlaceholder', { defaultValue: 'Nhập mã phiếu...' })} value={receiptNo} onChange={(e) => setReceiptNo(e.target.value)} />
            <AppSelect label={t('common:labels.status')} options={statusOptions} value={status} onValueChange={setStatus} />
            <AppInput label={t('admin:goodsReceipts.filters.fromDate', { defaultValue: 'Từ ngày' })} type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <AppInput label={t('admin:goodsReceipts.filters.toDate', { defaultValue: 'Đến ngày' })} type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton variant='outline' size='sm' onClick={() => { setSearch(''); setReceiptNo(''); setStatus(ALL); setDateFrom(''); setDateTo(''); setAppliedSearch(''); setAppliedReceiptNo(''); setAppliedStatus(''); setAppliedDateFrom(''); setAppliedDateTo(''); setPage(1); }}><X size={14} className='mr-1' />{t('common:actions.reset')}</AppButton>
            <AppButton size='sm' onClick={() => { setAppliedSearch(search); setAppliedReceiptNo(receiptNo); setAppliedStatus(status === ALL ? '' : status); setAppliedDateFrom(dateFrom); setAppliedDateTo(dateTo); setPage(1); }} disabled={isLoading}>{t('common:actions.confirm')}</AppButton>
          </div>
        </div>
      </AppCard>

      {isLoading && items.length === 0 ? <AppCard noPadding><LoadingState variant='table' className='p-6' /></AppCard> : error && items.length === 0 ? <ErrorState title={t('admin:goodsReceipts.title')} message={error} retry={load} /> : items.length === 0 ? <EmptyState title={t('admin:goodsReceipts.empty')} description={t('common:states.emptyFiltered')} /> : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'><AppTable<GoodsReceipt> tableTestId='admin-goods-receipt-table' columns={columns} data={items} rowKey={(item) => item.id} /></div>
          <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('admin:goodsReceipts.actions.createTitle', { defaultValue: 'Tạo phiếu nhập kho' })}</DialogTitle></DialogHeader>
          <div className='grid grid-cols-1 gap-3'>
            <AppSelect label={t('admin:goodsReceipts.form.purchaseOrder', { defaultValue: 'Phiếu mua' })} placeholder={t('common:actions.select')} value={form.purchaseOrderId} options={poOptions.map((x) => ({ value: x.value, label: x.label }))} onValueChange={(v) => {
              const po = poOptions.find((x) => x.value === v);
              setForm((p) => ({ ...p, purchaseOrderId: v, supplierId: po?.supplierId || p.supplierId }));
            }} />
            <AppSelect
              label={t('admin:goodsReceipts.form.supplier', { defaultValue: 'Nhà cung cấp' })}
              placeholder={t('common:actions.select')}
              value={form.supplierId}
              options={supplierOptions}
              onValueChange={(v) => setForm((p) => ({ ...p, supplierId: v }))}
            />
            <AppSelect label={t('admin:goodsReceipts.form.branch', { defaultValue: 'Chi nhánh' })} placeholder={t('common:actions.selectBranch')} value={form.branchId} options={branchOptions} onValueChange={(v) => setForm((p) => ({ ...p, branchId: v }))} />
            <AppSelect label={t('admin:goodsReceipts.form.warehouse', { defaultValue: 'Kho nhập' })} placeholder={t('common:actions.selectWarehouse')} value={form.warehouseId} options={warehouseOptions} onValueChange={(v) => setForm((p) => ({ ...p, warehouseId: v }))} />
            <AppInput label={t('admin:goodsReceipts.form.receivedAt', { defaultValue: 'Ngày nhận' })} type='date' value={form.receivedAt} onChange={(e) => setForm((p) => ({ ...p, receivedAt: e.target.value }))} />
            <AppInput label={t('admin:goodsReceipts.form.note', { defaultValue: 'Ghi chú' })} value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
            {form.items.map((item, idx) => (
              <div key={idx} className='grid grid-cols-12 gap-2 rounded border border-border p-2'>
                <div className='col-span-6'><AppSelect label={t('admin:goodsReceipts.form.product', { defaultValue: 'Sản phẩm' })} placeholder={t('common:actions.select')} value={item.productId} options={productOptions.map((p) => ({ value: p.value, label: p.sku ? `${p.sku} - ${p.label}` : p.label }))} onValueChange={(v) => setForm((prev) => { const next = [...prev.items]; next[idx] = { ...next[idx], productId: v }; return { ...prev, items: next }; })} /></div>
                <div className='col-span-3'><AppInput label={t('admin:goodsReceipts.form.quantity', { defaultValue: 'Số lượng' })} type='number' min={1} value={String(item.quantity)} onChange={(e) => setForm((prev) => { const next = [...prev.items]; next[idx] = { ...next[idx], quantity: Number(e.target.value || 1) }; return { ...prev, items: next }; })} /></div>
                <div className='col-span-3'><AppInput label={t('admin:goodsReceipts.form.unitCost', { defaultValue: 'Đơn giá' })} type='number' min={0} value={String(item.unitCost)} onChange={(e) => setForm((prev) => { const next = [...prev.items]; next[idx] = { ...next[idx], unitCost: Number(e.target.value || 0) }; return { ...prev, items: next }; })} /></div>
                <div className='col-span-4'><AppInput label={t('admin:goodsReceipts.form.batchNo', { defaultValue: 'Mã lô' })} value={item.batchNo} onChange={(e) => setForm((prev) => { const next = [...prev.items]; next[idx] = { ...next[idx], batchNo: e.target.value }; return { ...prev, items: next }; })} /></div>
                <div className='col-span-4'><AppInput label={t('admin:goodsReceipts.form.manufactureDate', { defaultValue: 'NSX' })} type='date' value={item.manufactureDate} onChange={(e) => setForm((prev) => { const next = [...prev.items]; next[idx] = { ...next[idx], manufactureDate: e.target.value }; return { ...prev, items: next }; })} /></div>
                <div className='col-span-4'><AppInput label={t('admin:goodsReceipts.form.expiryDate', { defaultValue: 'HSD' })} type='date' value={item.expiryDate} onChange={(e) => setForm((prev) => { const next = [...prev.items]; next[idx] = { ...next[idx], expiryDate: e.target.value }; return { ...prev, items: next }; })} /></div>
              </div>
            ))}
            <div className='flex gap-2'>
              <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: [...p.items, { productId: '', batchNo: '', expiryDate: '', manufactureDate: '', quantity: 1, unitCost: 0 }] }))}>+ {t('admin:goodsReceipts.actions.addRow', { defaultValue: 'Thêm dòng' })}</AppButton>
              {form.items.length > 1 && <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: p.items.slice(0, -1) }))}>- {t('admin:goodsReceipts.actions.removeRow', { defaultValue: 'Xóa dòng' })}</AppButton>}
            </div>
          </div>
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setCreateOpen(false)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={creating} onClick={async () => {
              if (form.items.some((i) => !i.productId || !i.batchNo || !i.expiryDate || i.quantity <= 0)) {
                push(t('admin:goodsReceipts.messages.invalidForm', { defaultValue: 'Vui lòng nhập đủ dòng sản phẩm.' }), 'error');
                return;
              }
              try {
                setCreating(true);
                await goodsReceiptApi.create({
                  purchaseOrderId: form.purchaseOrderId || undefined,
                  supplierId: form.supplierId || undefined,
                  warehouseId: form.warehouseId || undefined,
                  branchId: form.branchId || undefined,
                  receivedAt: form.receivedAt || undefined,
                  note: form.note || undefined,
                  items: form.items.map((i) => ({
                    productId: i.productId,
                    batchNo: i.batchNo,
                    expiryDate: i.expiryDate,
                    manufactureDate: i.manufactureDate || undefined,
                    quantity: i.quantity,
                    unitCost: i.unitCost,
                  })),
                });
                push(t('admin:goodsReceipts.messages.createSuccess', { defaultValue: 'Tạo phiếu nhập thành công.' }), 'success');
                setCreateOpen(false);
                await load();
              } catch (e: any) {
                push(toVietnameseApiError(e, t('admin:goodsReceipts.messages.createFailed', { defaultValue: 'Tạo phiếu nhập thất bại.' })), 'error');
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

export default GoodsReceiptsPage;
