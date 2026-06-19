import React, { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { GoodsReceipt } from '@services/operation/operation.types';
import { toVietnameseApiError } from '@utils/api-error';
import { catalogService } from '@services/catalog/catalog.service';
import { useToast } from '@stores/toast.store';
import { useTranslation } from 'react-i18next';
import { useBranchContext } from '@hooks/useBranchContext';
import { formatVndInput, parseVndInput } from '@utils/formatters';
import { cn } from '@/lib/utils';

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
const createEmptyFormItem = (): FormItem => ({
  productId: '',
  batchNo: '',
  expiryDate: '',
  manufactureDate: '',
  quantity: 0,
  unitCost: 0,
});

const formatDateCode = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

const buildSequenceCode = (length: number) =>
  String(Math.floor(Math.random() * 10 ** length)).padStart(length, '0');

const formatSupplierLabel = (supplierId?: string, supplierName?: string) => {
  if (supplierName && supplierName.trim()) return supplierName.trim();
  if (!supplierId) return '';
  return `NCC ${supplierId.slice(0, 8)}`;
};

const GoodsReceiptsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [searchParams] = useSearchParams();
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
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
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [poOptions, setPoOptions] = useState<Array<{ value: string; label: string; supplierId?: string; supplierName?: string }>>([]);
  const [supplierOptions, setSupplierOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<Array<{ value: string; label: string; branchId?: string }>>([]);
  const [branchOptions, setBranchOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [productOptions, setProductOptions] = useState<Array<{ value: string; label: string; sku?: string }>>([]);
  const [form, setForm] = useState({ purchaseOrderId: '', supplierId: '', warehouseId: '', branchId: '', receivedAt: '', note: '', items: [createEmptyFormItem()] as FormItem[] });
  const prefillProductId = searchParams.get('productId') || '';
  const prefillProductName = searchParams.get('productName') || '';
  const prefillSku = searchParams.get('sku') || '';
  const prefillBranchId = searchParams.get('branchId') || selectedBranchId || '';
  const prefillWarehouseId = searchParams.get('warehouseId') || selectedWarehouseId || '';
  const shouldOpenCreate = searchParams.get('openCreate') === 'true';
  const availableWarehouseOptions = form.branchId
    ? warehouseOptions.filter((warehouse) => !warehouse.branchId || warehouse.branchId === form.branchId)
    : warehouseOptions;
  const prefillMode = shouldOpenCreate && !!prefillProductId;
  const firstItem = form.items[0] ?? createEmptyFormItem();
  const selectedProductIds = form.items
    .filter((item) => item.productId)
    .map((item) => item.productId);
  const visibleFormItems = prefillMode
    ? form.items.slice(0, 1)
    : form.items.filter((item) => item.productId);
  const filteredProductOptions = productOptions.filter((product) => {
    const keyword = productSearch.trim().toLowerCase();
    if (!keyword) return true;
    const haystack = `${product.sku || ''} ${product.label}`.toLowerCase();
    return haystack.includes(keyword);
  });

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
        const [poRes, grRes, whRes, brRes, prRes, prefillProduct] = await Promise.all([
          purchaseOrderApi.list({ page: 1, limit: 100 }),
          goodsReceiptApi.list({ page: 1, limit: 100 }),
          warehouseApi.list({ page: 1, limit: 100 }),
          branchApi.list({ page: 1, limit: 100 }),
          catalogService.getProducts({ page: 1, limit: 100 }),
          prefillProductId ? catalogService.getProduct(prefillProductId).catch(() => null) : Promise.resolve(null),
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
        setWarehouseOptions((whRes.items || []).map((w) => ({ value: w.id, label: w.name || w.code || w.id, branchId: w.branchId || undefined })));
        setBranchOptions((brRes.items || []).map((b) => ({ value: b.id, label: b.name || b.code || b.id })));
        const productMap = new Map<string, { value: string; label: string; sku?: string }>();
        (prRes.items || []).forEach((product) => {
          productMap.set(product.id, {
            value: product.id,
            label: product.name,
            sku: product.sku,
          });
        });
        if (prefillProduct) {
          productMap.set(prefillProduct.id, {
            value: prefillProduct.id,
            label: prefillProduct.name,
            sku: prefillProduct.sku,
          });
        }
        setProductOptions(Array.from(productMap.values()));
      } catch {
        // ignore
      }
    };
    void loadRefs();
  }, [prefillProductId]);

  useEffect(() => {
    if (!shouldOpenCreate || !prefillProductId) return;
    setCreateOpen(true);
    setForm((previous) => ({
      ...previous,
      branchId: previous.branchId || prefillBranchId,
      warehouseId: previous.warehouseId || prefillWarehouseId,
      note: previous.note || 'Nhập tồn để kích hoạt sản phẩm từ trang Sản phẩm.',
      items: previous.items.map((item, index) =>
        index === 0 ? { ...item, productId: prefillProductId } : item,
      ),
    }));
  }, [prefillBranchId, prefillProductId, prefillWarehouseId, shouldOpenCreate]);

  const updateFirstItem = (patch: Partial<FormItem>) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, index) => (index === 0 ? { ...item, ...patch } : item)),
    }));
  };

  const updateFormItem = (index: number, patch: Partial<FormItem>) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleGenerateBatchNo = () => {
    updateFirstItem({ batchNo: `LOT-${formatDateCode()}-${buildSequenceCode(3)}` });
  };

  const handleGenerateBatchNoForItem = (index: number) => {
    updateFormItem(index, { batchNo: `LOT-${formatDateCode()}-${buildSequenceCode(3)}` });
  };

  const toggleProductSelection = (productId: string, checked: boolean) => {
    setForm((previous) => {
      const exists = previous.items.some((item) => item.productId === productId);

      if (checked) {
        if (exists) return previous;
        return {
          ...previous,
          items: [...previous.items.filter((item) => item.productId), { ...createEmptyFormItem(), productId }],
        };
      }

      return {
        ...previous,
        items: previous.items.filter((item) => item.productId !== productId),
      };
    });
  };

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
        <DialogContent className='max-h-[90vh] w-[min(1100px,calc(100vw-2rem))] overflow-y-auto'>
          <DialogHeader><DialogTitle>{t('admin:goodsReceipts.actions.createTitle', { defaultValue: 'Tạo phiếu nhập kho' })}</DialogTitle></DialogHeader>
          {prefillMode ? (
            <div className='space-y-4'>
              <div className='rounded-2xl border border-border bg-muted/10 p-4'>
                <h3 className='text-lg font-bold text-foreground'>Tồn kho ban đầu</h3>
                <p className='mt-2 text-sm text-muted-foreground'>
                  Nhập tồn kho/lô hàng ngay để hệ thống sẵn sàng theo dõi số lượng và hạn dùng.
                </p>
              </div>

              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <AppSelect
                  label='Chi nhánh'
                  required
                  placeholder='Chọn chi nhánh'
                  value={form.branchId}
                  options={branchOptions}
                  onValueChange={(value) =>
                    setForm((previous) => ({
                      ...previous,
                      branchId: value,
                      warehouseId: warehouseOptions.find((warehouse) => warehouse.branchId === value)?.value || '',
                    }))
                  }
                />
                <AppSelect
                  label='Kho nhập'
                  required
                  placeholder='Chọn kho'
                  value={form.warehouseId}
                  options={availableWarehouseOptions.map((warehouse) => ({ value: warehouse.value, label: warehouse.label }))}
                  onValueChange={(value) => setForm((previous) => ({ ...previous, warehouseId: value }))}
                />
                <AppSelect
                  label='Nhà cung cấp'
                  placeholder='Chưa chọn nhà cung cấp'
                  value={form.supplierId}
                  options={supplierOptions}
                  onValueChange={(value) => setForm((previous) => ({ ...previous, supplierId: value }))}
                />
                <div>
                  <div className='mb-2 flex items-center justify-between gap-3'>
                    <label className='block text-sm font-bold text-muted-foreground'>Mã lô <span className='text-red-600'>*</span></label>
                    <button type='button' onClick={handleGenerateBatchNo} className='text-xs font-semibold text-primary hover:underline'>
                      Gợi ý LOT
                    </button>
                  </div>
                  <input
                    value={firstItem.batchNo}
                    onChange={(e) => updateFirstItem({ batchNo: e.target.value })}
                    className='w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 font-mono uppercase'
                    placeholder='LOT-YYYYMMDD-001'
                  />
                  <p className='mt-2 text-xs text-muted-foreground'>Mẫu gợi ý: LOT-YYYYMMDD-001</p>
                </div>
                <div>
                  <label className='mb-2 block text-sm font-bold text-muted-foreground'>Số lượng nhập <span className='text-red-600'>*</span></label>
                  <input
                    type='text'
                    inputMode='numeric'
                    value={firstItem.quantity > 0 ? String(firstItem.quantity) : ''}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      updateFirstItem({ quantity: digits ? Number(digits) : 0 });
                    }}
                    className='w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5'
                    placeholder='Nhập số lượng'
                  />
                </div>
                <div>
                  <label className='mb-2 block text-sm font-bold text-muted-foreground'>Ngày sản xuất <span className='text-red-600'>*</span></label>
                  <input
                    type='date'
                    value={firstItem.manufactureDate}
                    onChange={(e) => updateFirstItem({ manufactureDate: e.target.value })}
                    className='w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5'
                  />
                </div>
                <div>
                  <label className='mb-2 block text-sm font-bold text-muted-foreground'>Hạn sử dụng <span className='text-red-600'>*</span></label>
                  <input
                    type='date'
                    value={firstItem.expiryDate}
                    onChange={(e) => updateFirstItem({ expiryDate: e.target.value })}
                    className='w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5'
                  />
                </div>
                <div className='md:col-span-2'>
                  <label className='mb-2 block text-sm font-bold text-muted-foreground'>Giá vốn <span className='text-red-600'>*</span></label>
                  <div className='relative'>
                    <input
                      type='text'
                      inputMode='numeric'
                      value={formatVndInput(firstItem.unitCost)}
                      onChange={(e) => updateFirstItem({ unitCost: parseVndInput(e.target.value) })}
                      placeholder='Nhập giá vốn'
                      className='w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 pr-16 text-right font-semibold'
                    />
                    <span className='pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-bold text-muted-foreground'>VND</span>
                  </div>
                </div>
              </div>

              <div className='rounded-xl border border-dashed border-border bg-muted/10 px-4 py-3 text-sm text-muted-foreground'>
                Đang nhập tồn cho sản phẩm: {prefillSku ? `${prefillSku} - ` : ''}{prefillProductName || firstItem.productId}
              </div>
            </div>
          ) : (
            <div className='grid grid-cols-1 gap-3'>
              <AppSelect label={t('admin:goodsReceipts.form.purchaseOrder', { defaultValue: 'Phiếu mua' })} placeholder={t('common:actions.select')} value={form.purchaseOrderId} options={poOptions.map((x) => ({ value: x.value, label: x.label }))} onValueChange={(v) => {
                const po = poOptions.find((x) => x.value === v);
                setForm((p) => ({ ...p, purchaseOrderId: v, supplierId: po?.supplierId || p.supplierId }));
              }} />
              <AppSelect
                label={t('admin:goodsReceipts.form.supplier', { defaultValue: 'Nhà cung cấp' })}
                placeholder='Chưa chọn nhà cung cấp'
                value={form.supplierId}
                options={supplierOptions}
                onValueChange={(v) => setForm((p) => ({ ...p, supplierId: v }))}
              />
              <AppSelect label={t('admin:goodsReceipts.form.branch', { defaultValue: 'Chi nhánh' })} placeholder={t('common:actions.selectBranch')} value={form.branchId} options={branchOptions} onValueChange={(v) => setForm((p) => ({ ...p, branchId: v }))} />
              <AppSelect label={t('admin:goodsReceipts.form.warehouse', { defaultValue: 'Kho nhập' })} placeholder={t('common:actions.selectWarehouse')} value={form.warehouseId} options={availableWarehouseOptions.map((warehouse) => ({ value: warehouse.value, label: warehouse.label }))} onValueChange={(v) => setForm((p) => ({ ...p, warehouseId: v }))} />
              <AppInput label={t('admin:goodsReceipts.form.receivedAt', { defaultValue: 'Ngày nhận' })} type='date' value={form.receivedAt} onChange={(e) => setForm((p) => ({ ...p, receivedAt: e.target.value }))} />
              <AppInput label={t('admin:goodsReceipts.form.note', { defaultValue: 'Ghi chú' })} value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
              <div className='space-y-2'>
                <label className='block text-sm font-bold text-muted-foreground'>Sản phẩm</label>
                <Popover open={productPickerOpen} onOpenChange={setProductPickerOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type='button'
                      className='flex w-full items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-left'
                    >
                      <span className={cn('truncate text-sm', selectedProductIds.length ? 'text-foreground' : 'text-muted-foreground')}>
                        {selectedProductIds.length
                          ? `Đã chọn ${selectedProductIds.length} sản phẩm`
                          : 'Tìm kiếm và tích chọn sản phẩm'}
                      </span>
                      <ChevronDown className='h-4 w-4 text-muted-foreground' />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align='start' className='w-[min(680px,calc(100vw-3rem))] p-0'>
                    <div className='border-b border-border p-3'>
                      <AppInput
                        placeholder='Tìm theo tên sản phẩm hoặc SKU'
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                      />
                    </div>
                    <div className='max-h-80 overflow-y-auto p-2'>
                      {filteredProductOptions.length === 0 ? (
                        <div className='px-3 py-6 text-sm text-muted-foreground'>
                          Không tìm thấy sản phẩm phù hợp.
                        </div>
                      ) : (
                        filteredProductOptions.map((product) => {
                          const checked = selectedProductIds.includes(product.value);
                          return (
                            <label
                              key={product.value}
                              className='flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2 hover:bg-muted/50'
                            >
                              <Checkbox
                                checked={checked}
                                onCheckedChange={(value) => toggleProductSelection(product.value, value === true)}
                                className='mt-1'
                              />
                              <div className='min-w-0 flex-1'>
                                <div className='truncate text-sm font-medium text-foreground'>
                                  {product.sku ? `${product.sku} - ` : ''}
                                  {product.label}
                                </div>
                              </div>
                              {checked ? <Check className='mt-0.5 h-4 w-4 text-primary' /> : null}
                            </label>
                          );
                        })
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
                {selectedProductIds.length > 0 ? (
                  <div className='flex flex-wrap gap-2'>
                    {selectedProductIds.map((productId) => {
                      const product = productOptions.find((option) => option.value === productId);
                      const label = product ? `${product.sku ? `${product.sku} - ` : ''}${product.label}` : productId;
                      return (
                        <span
                          key={productId}
                          className='inline-flex items-center gap-2 rounded-full border border-border bg-muted/30 px-3 py-1 text-xs text-foreground'
                        >
                          <span className='max-w-60 truncate'>{label}</span>
                          <button
                            type='button'
                            className='text-muted-foreground hover:text-foreground'
                            onClick={() => toggleProductSelection(productId, false)}
                          >
                            <X className='h-3.5 w-3.5' />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                ) : null}
              </div>
              {visibleFormItems.map((item) => {
                const idx = form.items.findIndex((formItem) => formItem.productId === item.productId);
                const product = productOptions.find((option) => option.value === item.productId);

                return (
                  <div key={item.productId || idx} className='grid grid-cols-12 gap-2 rounded border border-border p-2'>
                    <div className='col-span-12'>
                      <label className='mb-2 block text-sm font-bold text-muted-foreground'>Sản phẩm</label>
                      <div className='rounded-xl border border-border bg-muted/20 px-4 py-2.5 text-sm font-medium text-foreground'>
                        {product ? `${product.sku ? `${product.sku} - ` : ''}${product.label}` : item.productId}
                      </div>
                    </div>
                    <div className='col-span-3'><AppInput label={t('admin:goodsReceipts.form.quantity', { defaultValue: 'Số lượng' })} type='number' min={0} placeholder='Nhập số lượng' value={item.quantity > 0 ? String(item.quantity) : ''} onChange={(e) => updateFormItem(idx, { quantity: e.target.value === '' ? 0 : Number(e.target.value) })} /></div>
                    <div className='col-span-3'><AppInput label={t('admin:goodsReceipts.form.unitCost', { defaultValue: 'Đơn giá' })} type='number' min={0} value={String(item.unitCost)} onChange={(e) => updateFormItem(idx, { unitCost: Number(e.target.value || 0) })} /></div>
                    <div className='col-span-4'>
                      <div className='mb-2 flex items-center justify-between gap-3'>
                        <label className='block text-sm font-bold text-muted-foreground'>Mã lô <span className='text-red-600'>*</span></label>
                        <button type='button' onClick={() => handleGenerateBatchNoForItem(idx)} className='text-xs font-semibold text-primary hover:underline'>
                          Gợi ý LOT
                        </button>
                      </div>
                      <input
                        value={item.batchNo}
                        onChange={(e) => updateFormItem(idx, { batchNo: e.target.value })}
                        className='w-full rounded-xl border border-border bg-muted/40 px-4 py-2.5 font-mono uppercase'
                        placeholder='LOT-YYYYMMDD-001'
                      />
                      <p className='mt-2 text-xs text-muted-foreground'>Mẫu gợi ý: LOT-YYYYMMDD-001</p>
                    </div>
                    <div className='col-span-4'><AppInput label={t('admin:goodsReceipts.form.manufactureDate', { defaultValue: 'NSX' })} type='date' value={item.manufactureDate} onChange={(e) => updateFormItem(idx, { manufactureDate: e.target.value })} /></div>
                    <div className='col-span-4'><AppInput label={t('admin:goodsReceipts.form.expiryDate', { defaultValue: 'HSD' })} type='date' value={item.expiryDate} onChange={(e) => updateFormItem(idx, { expiryDate: e.target.value })} /></div>
                  </div>
                );
              })}
            </div>
          )}
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setCreateOpen(false)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={creating} onClick={async () => {
              if (!form.branchId || !form.warehouseId) {
                push('Vui lòng chọn đầy đủ chi nhánh và kho nhập.', 'error');
                return;
              }
              const submitItems = prefillMode ? form.items.slice(0, 1) : form.items.filter((item) => item.productId);
              if (submitItems.length === 0) {
                push('Vui lòng chọn ít nhất một sản phẩm.', 'error');
                return;
              }
              if (
                submitItems.some(
                  (i) =>
                    !i.productId ||
                    !i.batchNo ||
                    !i.manufactureDate ||
                    !i.expiryDate ||
                    i.quantity <= 0,
                )
              ) {
                push('Vui lòng nhập đầy đủ thông tin tồn kho.', 'error');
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
                  items: submitItems.map((i) => ({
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
