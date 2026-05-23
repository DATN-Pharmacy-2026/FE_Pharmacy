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
import type { PurchaseOrder } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';
import { catalogService } from '@services/catalog/catalog.service';
import { useToast } from '@stores/toast.store';
import { useTranslation } from 'react-i18next';

const ALL = '__ALL__';

const STATUS_BADGE: Record<string, { cls: string }> = {
  DRAFT: { cls: 'bg-muted text-muted-foreground border-border' },
  PENDING_APPROVAL: { cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25' },
  APPROVED: { cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25' },
  PARTIALLY_RECEIVED: { cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25' },
  RECEIVED: { cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25' },
  CANCELLED: { cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25' },
};

const StatusBadge: React.FC<{ status?: string; labelResolver: (status: string) => string }> = ({ status, labelResolver }) => {
  if (!status) return <span className='text-muted-foreground'>-</span>;
  const cfg = STATUS_BADGE[status];
  if (!cfg) return <AppBadge className='bg-muted text-muted-foreground border-border'>{status}</AppBadge>;
  return <AppBadge className={cfg.cls}>{labelResolver(status)}</AppBadge>;
};

const formatCurrency = (amount?: number) =>
  amount != null ? amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }) : '-';
const formatSupplierLabel = (supplierId?: string, supplierName?: string) => {
  if (supplierName && supplierName.trim()) return supplierName.trim();
  if (!supplierId) return '';
  return `NCC ${supplierId.slice(0, 8)}`;
};

type FormItem = { productId: string; quantity: number; unitCost: number };

const PurchaseOrdersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const statusLabelMap: Record<string, string> = {
    DRAFT: t('admin:purchaseOrders.statuses.draft', { defaultValue: 'Bản nháp' }),
    PENDING_APPROVAL: t('admin:purchaseOrders.statuses.pendingApproval', { defaultValue: 'Chờ duyệt' }),
    APPROVED: t('admin:purchaseOrders.statuses.approved', { defaultValue: 'Đã duyệt' }),
    PARTIALLY_RECEIVED: t('admin:purchaseOrders.statuses.partialReceived', { defaultValue: 'Nhận một phần' }),
    RECEIVED: t('admin:purchaseOrders.statuses.received', { defaultValue: 'Đã nhận' }),
    CANCELLED: t('admin:purchaseOrders.statuses.cancelled', { defaultValue: 'Đã hủy' }),
  };
  const getStatusLabel = (value?: string) => {
    if (!value) return '-';
    return statusLabelMap[value] ?? value;
  };
  const statusOptions = [
    { label: t('admin:purchaseOrders.filters.allStatuses', { defaultValue: 'Tất cả trạng thái' }), value: ALL },
    { label: t('admin:purchaseOrders.statuses.draft', { defaultValue: 'Bản nháp' }), value: 'DRAFT' },
    { label: t('admin:purchaseOrders.statuses.pendingApproval', { defaultValue: 'Chờ duyệt' }), value: 'PENDING_APPROVAL' },
    { label: t('admin:purchaseOrders.statuses.approved', { defaultValue: 'Đã duyệt' }), value: 'APPROVED' },
    { label: t('admin:purchaseOrders.statuses.partialReceived', { defaultValue: 'Nhận một phần' }), value: 'PARTIALLY_RECEIVED' },
    { label: t('admin:purchaseOrders.statuses.received', { defaultValue: 'Đã nhận' }), value: 'RECEIVED' },
    { label: t('admin:purchaseOrders.statuses.cancelled', { defaultValue: 'Đã hủy' }), value: 'CANCELLED' },
  ];
  const { push } = useToast();
  const [items, setItems] = useState<PurchaseOrder[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const limit = 20;

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(ALL);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('');
  const [appliedDateFrom, setAppliedDateFrom] = useState('');
  const [appliedDateTo, setAppliedDateTo] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [supplierOptions, setSupplierOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [branchOptions, setBranchOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [productOptions, setProductOptions] = useState<Array<{ value: string; label: string; sku?: string }>>([]);
  const [form, setForm] = useState({
    supplierId: '',
    warehouseId: '',
    branchId: '',
    expectedDate: '',
    items: [{ productId: '', quantity: 1, unitCost: 0 }] as FormItem[],
  });

  const load = useCallback(async () => {
    const params: Record<string, unknown> = { page, limit };
    if (appliedSearch) params.search = appliedSearch;
    if (appliedStatus) params.status = appliedStatus;
    if (appliedDateFrom) params.dateFrom = appliedDateFrom;
    if (appliedDateTo) params.dateTo = appliedDateTo;

    try {
      setIsLoading(true);
      const res = await purchaseOrderApi.list(params);
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, t('admin:purchaseOrders.loadFailed')));
    } finally {
      setIsLoading(false);
    }
  }, [page, appliedSearch, appliedStatus, appliedDateFrom, appliedDateTo]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const [poRes, grRes, whRes, brRes, prRes] = await Promise.all([
          purchaseOrderApi.list({ page: 1, limit: 100 }),
          // Use goods receipts as extra source to resolve supplier display names.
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
        setWarehouseOptions((whRes.items || []).map((w) => ({ value: w.id, label: w.name || w.code || w.id })));
        setBranchOptions((brRes.items || []).map((b) => ({ value: b.id, label: b.name || b.code || b.id })));
        setProductOptions((prRes.items || []).map((p) => ({ value: p.id, label: p.name, sku: p.sku })));
      } catch {
        // ignore
      }
    };
    void loadRefs();
  }, []);

  const handleApply = () => {
    setAppliedSearch(search);
    setAppliedStatus(status === ALL ? '' : status);
    setAppliedDateFrom(dateFrom);
    setAppliedDateTo(dateTo);
    setPage(1);
  };

  const handleReset = () => {
    setSearch('');
    setStatus(ALL);
    setDateFrom('');
    setDateTo('');
    setAppliedSearch('');
    setAppliedStatus('');
    setAppliedDateFrom('');
    setAppliedDateTo('');
    setPage(1);
  };

  const updateStatus = async (order: PurchaseOrder, nextStatus: string, confirmMessage: string) => {
    if (!order.id) return;
    if (!window.confirm(confirmMessage)) return;
    try {
      setActioningId(order.id);
      await purchaseOrderApi.updateStatus(order.id, { status: nextStatus });
      push('Cap nhat trang thai thanh cong.', 'success');
      await load();
    } catch (e: any) {
      push(toVietnameseApiError(e, 'Cap nhat trang thai that bai.'), 'error');
    } finally {
      setActioningId(null);
    }
  };

  const cancelOrder = async (order: PurchaseOrder) => {
    if (!order.id) return;
    if (!window.confirm('Xac nhan rut/huy phieu mua nay?')) return;
    try {
      setActioningId(order.id);
      await purchaseOrderApi.remove(order.id);
      push('Da rut/huy phieu mua.', 'success');
      await load();
    } catch (e: any) {
      push(toVietnameseApiError(e, 'Rut/huy phieu mua that bai.'), 'error');
    } finally {
      setActioningId(null);
    }
  };

  const columns: AppTableColumn<PurchaseOrder>[] = [
    { header: t('admin:purchaseOrders.columns.orderNo', { defaultValue: 'Số phiếu' }), cell: (item) => item.poNo || item.code || item.id.slice(0, 8) },
    { header: t('admin:purchaseOrders.columns.supplier', { defaultValue: 'Nhà cung cấp' }), cell: (item) => formatSupplierLabel(item.supplierId, item.supplierName) || '-' },
    { header: t('common:labels.status'), cell: (item) => <StatusBadge status={item.status} labelResolver={getStatusLabel} /> },
    { header: t('admin:purchaseOrders.columns.totalAmount', { defaultValue: 'Tổng tiền' }), cell: (item) => formatCurrency(item.totalAmount) },
    { header: t('admin:purchaseOrders.columns.expectedDate', { defaultValue: 'Ngày dự kiến' }), cell: (item) => (item.expectedDate ? new Date(item.expectedDate).toLocaleDateString('vi-VN') : '-') },
    { header: t('common:labels.created'), cell: (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString('vi-VN') : '-') },
    {
      header: t('common:labels.actions'),
      cell: (item) => {
        const busy = actioningId === item.id;
        if (item.status === 'DRAFT') {
          return (
            <div className='flex items-center gap-2'>
              <AppButton size='sm' disabled={busy} onClick={() => void updateStatus(item, 'PENDING_APPROVAL', 'Gui phieu sang trang thai cho duyet?')}>
                Gui duyet
              </AppButton>
              <AppButton size='sm' variant='ghost' disabled={busy} onClick={() => void cancelOrder(item)}>
                Rut yeu cau
              </AppButton>
            </div>
          );
        }
        if (item.status === 'PENDING_APPROVAL') {
          return (
            <div className='flex items-center gap-2'>
              <AppButton size='sm' disabled={busy} onClick={() => void updateStatus(item, 'APPROVED', 'Duyet phieu mua nay?')}>
                Duyet
              </AppButton>
              <AppButton size='sm' variant='ghost' disabled={busy} onClick={() => void cancelOrder(item)}>
                Tu choi/Huy
              </AppButton>
            </div>
          );
        }
        return <span className='text-muted-foreground'>-</span>;
      },
    },
    { header: t('admin:purchaseOrders.columns.detail', { defaultValue: 'Chi tiết' }), cell: (item) => <Link className='underline' to={`/purchase-orders/${item.id}`}>{t('common:actions.view')}</Link> },
  ];

  return (
    <div data-testid='admin-purchase-requests-page' className='space-y-5'>
      <AppPageHeader
        title={t('admin:purchaseOrders.title')}
        description={t('admin:purchaseOrders.description')}
        actions={<AppButton onClick={() => setCreateOpen(true)}>{t('admin:purchaseOrders.create')}</AppButton>}
      />
      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>{t('admin:purchaseOrders.filterTitle', { defaultValue: 'Bộ lọc' })}</span>
          </div>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            <AppInput label={t('common:actions.search')} placeholder={t('admin:purchaseOrders.searchPlaceholder', { defaultValue: 'Tìm theo số phiếu, nhà cung cấp...' })} value={search} onChange={(e) => setSearch(e.target.value)} />
            <AppSelect label={t('common:labels.status')} options={statusOptions} value={status} onValueChange={setStatus} />
            <AppInput label={t('admin:purchaseOrders.filters.fromDate', { defaultValue: 'Từ ngày' })} type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <AppInput label={t('admin:purchaseOrders.filters.toDate', { defaultValue: 'Đến ngày' })} type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton variant='outline' size='sm' onClick={handleReset}><X size={14} className='mr-1' />{t('common:actions.reset')}</AppButton>
            <AppButton size='sm' onClick={handleApply} disabled={isLoading}>{t('common:actions.confirm')}</AppButton>
          </div>
        </div>
      </AppCard>

      {isLoading && items.length === 0 ? (
        <AppCard noPadding><LoadingState variant='table' className='p-6' /></AppCard>
      ) : error && items.length === 0 ? (
        <ErrorState title={t('admin:purchaseOrders.title')} message={error} retry={load} />
      ) : items.length === 0 ? (
        <EmptyState title={t('admin:purchaseOrders.empty')} description={t('common:states.emptyFiltered')} />
      ) : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'>
            <AppTable<PurchaseOrder> tableTestId='admin-purchase-request-table' columns={columns} data={items} rowKey={(item) => item.id} />
          </div>
          <AppPagination page={page} limit={limit} total={total} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('admin:purchaseOrders.actions.createTitle', { defaultValue: 'Tạo phiếu đề xuất mua' })}</DialogTitle></DialogHeader>
          <div className='grid grid-cols-1 gap-3'>
            <AppSelect label={t('admin:purchaseOrders.form.supplier', { defaultValue: 'Nhà cung cấp' })} placeholder={t('common:actions.select')} value={form.supplierId} options={supplierOptions} onValueChange={(v) => setForm((p) => ({ ...p, supplierId: v }))} />
            <AppSelect label={t('admin:purchaseOrders.form.branch', { defaultValue: 'Chi nhánh' })} placeholder={t('common:actions.selectBranch')} value={form.branchId} options={branchOptions} onValueChange={(v) => setForm((p) => ({ ...p, branchId: v }))} />
            <AppSelect label={t('admin:purchaseOrders.form.warehouse', { defaultValue: 'Kho nhập' })} placeholder={t('common:actions.selectWarehouse')} value={form.warehouseId} options={warehouseOptions} onValueChange={(v) => setForm((p) => ({ ...p, warehouseId: v }))} />
            <AppInput label={t('admin:purchaseOrders.form.expectedDate', { defaultValue: 'Ngày dự kiến' })} type='date' value={form.expectedDate} onChange={(e) => setForm((p) => ({ ...p, expectedDate: e.target.value }))} />
            {form.items.map((item, idx) => (
              <div key={idx} className='grid grid-cols-12 gap-2 rounded border border-border p-2'>
                <div className='col-span-6'>
                  <AppSelect
                    label={t('admin:purchaseOrders.form.product', { defaultValue: 'Sản phẩm' })}
                    placeholder={t('common:actions.select')}
                    value={item.productId}
                    options={productOptions.map((p) => ({ value: p.value, label: p.sku ? `${p.sku} - ${p.label}` : p.label }))}
                    onValueChange={(v) => setForm((prev) => {
                      const next = [...prev.items];
                      next[idx] = { ...next[idx], productId: v };
                      return { ...prev, items: next };
                    })}
                  />
                </div>
                <div className='col-span-3'>
                  <AppInput label={t('admin:purchaseOrders.form.quantity', { defaultValue: 'Số lượng' })} type='number' min={1} value={String(item.quantity)} onChange={(e) => setForm((prev) => {
                    const next = [...prev.items];
                    next[idx] = { ...next[idx], quantity: Number(e.target.value || 1) };
                    return { ...prev, items: next };
                  })} />
                </div>
                <div className='col-span-3'>
                  <AppInput label={t('admin:purchaseOrders.form.unitCost', { defaultValue: 'Đơn giá' })} type='number' min={0} value={String(item.unitCost)} onChange={(e) => setForm((prev) => {
                    const next = [...prev.items];
                    next[idx] = { ...next[idx], unitCost: Number(e.target.value || 0) };
                    return { ...prev, items: next };
                  })} />
                </div>
              </div>
            ))}
            <div className='flex gap-2'>
              <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: [...p.items, { productId: '', quantity: 1, unitCost: 0 }] }))}>+ {t('admin:purchaseOrders.actions.addRow', { defaultValue: 'Thêm dòng' })}</AppButton>
              {form.items.length > 1 && <AppButton variant='ghost' onClick={() => setForm((p) => ({ ...p, items: p.items.slice(0, -1) }))}>- {t('admin:purchaseOrders.actions.removeRow', { defaultValue: 'Xóa dòng' })}</AppButton>}
            </div>
          </div>
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setCreateOpen(false)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={creating} onClick={async () => {
              if (!form.supplierId || form.items.some((i) => !i.productId || i.quantity <= 0)) {
                push(t('admin:purchaseOrders.messages.invalidForm', { defaultValue: 'Vui lòng chọn đủ nhà cung cấp và sản phẩm.' }), 'error');
                return;
              }
              try {
                setCreating(true);
                await purchaseOrderApi.create({
                  supplierId: form.supplierId,
                  warehouseId: form.warehouseId || undefined,
                  branchId: form.branchId || undefined,
                  expectedDate: form.expectedDate || undefined,
                  items: form.items.map((i) => {
                    const p = productOptions.find((x) => x.value === i.productId);
                    return {
                      productId: i.productId,
                      sku: p?.sku || i.productId,
                      productNameSnapshot: p?.label || i.productId,
                      quantity: i.quantity,
                      unitCost: i.unitCost,
                    };
                  }),
                });
                push(t('admin:purchaseOrders.messages.createSuccess', { defaultValue: 'Tạo phiếu mua thành công.' }), 'success');
                setCreateOpen(false);
                setForm({ supplierId: '', warehouseId: '', branchId: '', expectedDate: '', items: [{ productId: '', quantity: 1, unitCost: 0 }] });
                await load();
              } catch (e: any) {
                push(toVietnameseApiError(e, t('admin:purchaseOrders.messages.createFailed', { defaultValue: 'Tạo phiếu mua thất bại.' })), 'error');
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

export default PurchaseOrdersPage;
