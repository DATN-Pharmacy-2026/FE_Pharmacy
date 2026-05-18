import React, { useEffect, useState } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { branchApi } from '@services/operation/operation.api';
import { AppButton, AppCard, AppInput, AppPageHeader, AppPagination, AppTable, ConfirmDialog, EmptyState, ErrorState, LoadingState, RowActionButton, StatusBadge, type AppTableColumn } from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Branch, BranchMutationPayload } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { useToast } from '@stores/toast.store';

const unsupportedMessage = 'Chức năng chưa hỗ trợ trong demo.';
const failedMessage = 'Thao tác thất bại. Vui lòng thử lại.';

const BranchesPage: React.FC = () => {
  const { t } = useTranslation('common');
  const toast = useToast();
  const { setSelectedBranch } = useBranchContext();
  const [items, setItems] = useState<Branch[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<BranchMutationPayload>({ name: '', code: '', address: '', phone: '', isActive: true });

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await branchApi.list({ page, limit: 20 });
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

  useEffect(() => { void load(); }, [page]);

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await branchApi.remove(deleteTarget.id);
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
        await branchApi.update(editing.id, form);
        toast.push('Cập nhật thành công.', 'success');
      } else {
        await branchApi.create(form);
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

  const cols: AppTableColumn<Branch>[] = [
    { header: t('labels.branchName'), cell: (b) => b.name },
    { header: t('labels.code'), cell: (b) => b.code || '-' },
    { header: t('labels.status'), cell: (b) => <StatusBadge status={b.isActive === false ? 'inactive' : 'active'} /> },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (b) => (
        <div className="flex justify-end gap-2">
          <RowActionButton data-testid="branch-row-action-edit" label={t('actions.edit')} icon={<Pencil size={16} />} onClick={() => { setEditing(b); setForm({ name: b.name, code: b.code || '', address: b.address || '', phone: b.phone || '', isActive: b.isActive !== false }); setDialogOpen(true); }} />
          <RowActionButton data-testid="branch-row-action-delete" label={t('actions.delete')} icon={<Trash2 size={16} />} variant="danger" onClick={() => setDeleteTarget(b)} />
          <RowActionButton data-testid="branch-row-action-select" label={t('actions.selectBranch')} icon={<Check size={16} />} variant="success" onClick={() => { setSelectedBranch(b.id); toast.push('Đã chọn chi nhánh.', 'success'); }} />
        </div>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant="table" />;
  if (error) return <ErrorState title={t('pages.branches')} message={error} retry={load} />;

  return (
    <div data-testid="branch-page" className="space-y-4">
      <AppPageHeader title={t('pages.branches')} description="Quản lý danh sách chi nhánh và chọn chi nhánh làm việc." actions={<AppButton data-testid="branch-create-button" onClick={() => { setEditing(null); setForm({ name: '', code: '', address: '', phone: '', isActive: true }); setDialogOpen(true); }}>{t('actions.createBranch')}</AppButton>} />
      <AppCard noPadding>
        {items.length === 0 ? <EmptyState title={t('states.empty')} className="m-4" /> : <>
          <AppTable<Branch> tableTestId="branch-table" data={items} columns={cols} rowKey={(b) => b.id} />
          <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
        </>}
      </AppCard>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('confirm.deleteTitle')} description={t('confirm.deleteDescription')} confirmText={t('actions.delete')} cancelText={t('actions.cancel')} variant="danger" onConfirm={remove} onClose={() => setDeleteTarget(null)} loading={submitting} />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid={editing ? 'branch-edit-dialog' : 'branch-create-dialog'}>
          <DialogHeader><DialogTitle>{editing ? 'Cập nhật chi nhánh' : 'Tạo chi nhánh'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3">
            <AppInput label="Tên" required value={form.name || ''} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <AppInput label="Mã" value={form.code || ''} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
            <AppInput label="Địa chỉ" value={form.address || ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            <AppInput label="Số điện thoại" value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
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

export default BranchesPage;
