import React, { useEffect, useState } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { branchApi, warehouseApi } from '@services/operation/operation.api';
import { AppButton, AppCard, AppInput, AppPageHeader, AppPagination, AppSelect, AppTable, ConfirmDialog, EmptyState, ErrorState, LoadingState, RowActionButton, StatusBadge, type AppTableColumn } from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Warehouse, WarehouseMutationPayload } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { useToast } from '@stores/toast.store';

const unsupportedMessage = 'Chức năng chưa hỗ trợ trong demo.';
const failedMessage = 'Thao tác thất bại. Vui lòng thử lại.';

const WarehousesPage: React.FC = () => {
  const { t } = useTranslation('common');
  const toast = useToast();
  const { selectedBranchId, setSelectedWarehouse } = useBranchContext();
  const [items, setItems] = useState<Warehouse[]>([]);
  const [branchOptions, setBranchOptions] = useState<{ label: string; value: string }[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<WarehouseMutationPayload>({ name: '', code: '', branchId: '', address: '', location: '', isActive: true });

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await warehouseApi.list({ page, limit: 20, branchId: selectedBranchId || undefined });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('states.unavailable'));
    } finally {
      setIsLoading(false);
    }
  };

  const loadBranches = async () => {
    try {
      const res = await branchApi.list({ page: 1, limit: 200 });
      setBranchOptions(res.items.map((b) => ({ value: b.id, label: b.name })));
    } catch {
      setBranchOptions([]);
    }
  };

  useEffect(() => {
    void load();
    void loadBranches();
  }, [page, selectedBranchId]);

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await warehouseApi.remove(deleteTarget.id);
      toast.push('Xóa thành công.', 'success');
      setDeleteTarget(null);
      await load();
    } catch (e: any) {
      const status = e?.response?.status;
      toast.push(status === 404 || status === 405 ? unsupportedMessage : failedMessage, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const save = async () => {
    if (!form.name?.trim()) {
      toast.push('Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.', 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await warehouseApi.update(editing.id, form);
        toast.push('Cập nhật thành công.', 'success');
      } else {
        await warehouseApi.create(form);
        toast.push('Tạo mới thành công.', 'success');
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      const status = e?.response?.status;
      toast.push(status === 404 || status === 405 ? unsupportedMessage : failedMessage, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const cols: AppTableColumn<Warehouse>[] = [
    { header: t('labels.warehouseName'), cell: (w) => w.name },
    { header: t('labels.code'), cell: (w) => w.code || '-' },
    { header: t('labels.branch'), cell: (w) => branchOptions.find((b) => b.value === w.branchId)?.label || w.branchId || '-' },
    { header: t('labels.status'), cell: (w) => <StatusBadge status={w.isActive === false ? 'inactive' : 'active'} /> },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (w) => (
        <div className="flex justify-end gap-2">
          <RowActionButton data-testid="warehouse-row-action-edit" label={t('actions.edit')} icon={<Pencil size={16} />} onClick={() => { setEditing(w); setForm({ name: w.name, code: w.code || '', branchId: w.branchId || '', address: w.address || '', location: w.location || '', isActive: w.isActive !== false }); setDialogOpen(true); }} />
          <RowActionButton data-testid="warehouse-row-action-delete" label={t('actions.delete')} icon={<Trash2 size={16} />} variant="danger" onClick={() => setDeleteTarget(w)} />
          <RowActionButton data-testid="warehouse-row-action-select" label={t('actions.selectWarehouse')} icon={<Check size={16} />} variant="success" onClick={() => { setSelectedWarehouse(w.id); toast.push('Đã chọn kho.', 'success'); }} />
        </div>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant="table" />;
  if (error) return <ErrorState title={t('pages.warehouses')} message={error} retry={load} />;

  return (
    <div data-testid="warehouse-page" className="space-y-4">
      <AppPageHeader title={t('pages.warehouses')} description="Quản lý kho và chọn kho hoạt động cho nghiệp vụ." actions={<AppButton data-testid="warehouse-create-button" onClick={() => { setEditing(null); setForm({ name: '', code: '', branchId: selectedBranchId || '', address: '', location: '', isActive: true }); setDialogOpen(true); }}>{t('actions.createWarehouse')}</AppButton>} />
      <AppCard noPadding>
        {items.length === 0 ? <EmptyState title={t('states.empty')} className="m-4" /> : <>
          <AppTable<Warehouse> tableTestId="warehouse-table" columns={cols} data={items} rowKey={(w) => w.id} />
          <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
        </>}
      </AppCard>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('confirm.deleteTitle')} description={t('confirm.deleteDescription')} confirmText={t('actions.delete')} cancelText={t('actions.cancel')} variant="danger" onConfirm={remove} onClose={() => setDeleteTarget(null)} loading={submitting} />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid={editing ? 'warehouse-edit-dialog' : 'warehouse-create-dialog'}>
          <DialogHeader><DialogTitle>{editing ? 'Cập nhật kho' : 'Tạo kho'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3">
            <AppInput label="Tên" required value={form.name || ''} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <AppInput label="Mã" value={form.code || ''} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
            <AppSelect label="Chi nhánh" options={branchOptions} value={form.branchId} onValueChange={(value) => setForm((p) => ({ ...p, branchId: value }))} />
            <AppInput label="Địa chỉ" value={form.address || ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            <AppInput label="Vị trí" value={form.location || ''} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton variant="ghost" onClick={() => setDialogOpen(false)}>Hủy</AppButton>
            <AppButton loading={submitting} onClick={() => void save()}>{editing ? 'Cập nhật' : 'Tạo mới'}</AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WarehousesPage;
