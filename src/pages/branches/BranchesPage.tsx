import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { branchApi } from '@services/operation/operation.api';
import {
  AppButton,
  AppIconButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  RowActions,
  AppTable,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusBadge,
  type AppTableColumn,
} from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Branch, BranchMutationPayload } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { useToast } from '@stores/toast.store';

const BranchesPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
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
  const [form, setForm] = useState<BranchMutationPayload>({
    name: '',
    code: '',
    address: '',
    phone: '',
    isActive: true,
  });

  const load = useCallback(async () => {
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
  }, [page, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await branchApi.remove(deleteTarget.id);
      toast.push(t('admin:common.success.deleted'), 'success');
      setDeleteTarget(null);
      await load();
    } catch (e: any) {
      const status = e?.response?.status;
      toast.push(
        status === 404 || status === 405
          ? t('common:states.unavailable')
          : t('common:states.failure'),
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const save = async () => {
    if (!form.name?.trim()) {
      toast.push(t('admin:common.errors.saveFailed'), 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await branchApi.update(editing.id, form);
        toast.push(t('admin:common.success.updated'), 'success');
      } else {
        await branchApi.create(form);
        toast.push(t('admin:common.success.saved'), 'success');
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      const status = e?.response?.status;
      toast.push(
        status === 404 || status === 405
          ? t('common:states.unavailable')
          : t('common:states.failure'),
        'error',
      );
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
        <RowActions>
          <AppIconButton
            data-testid="branch-row-action-edit"
            variant="edit"
            icon={<Pencil size={16} />}
            onClick={() => {
              setEditing(b);
              setForm({
                name: b.name,
                code: b.code || '',
                address: b.address || '',
                phone: b.phone || '',
                isActive: b.isActive !== false,
              });
              setDialogOpen(true);
            }}
            title={t('actions.edit')}
            aria-label={t('actions.edit')}
          />
          <AppIconButton
            data-testid="branch-row-action-delete"
            variant="delete"
            icon={<Trash2 size={16} />}
            onClick={() => setDeleteTarget(b)}
            title={t('actions.delete')}
            aria-label={t('actions.delete')}
          />
          <AppIconButton
            data-testid="branch-row-action-select"
            variant="success"
            icon={<Check size={16} />}
            onClick={() => {
              setSelectedBranch(b.id);
              toast.push(t('common:actions.selectBranch'), 'success');
            }}
            title={t('actions.selectBranch')}
            aria-label={t('actions.selectBranch')}
          />
        </RowActions>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant="table" />;
  if (error) return <ErrorState title={t('pages.branches')} message={error} retry={load} />;

  return (
    <div data-testid="branch-page" className="space-y-4">
      <AppPageHeader
        title={t('pages.branches')}
        description={t('admin:branches.description')}
        actions={
          <AppButton
            variant="default"
            data-testid="branch-create-button"
            onClick={() => {
              setEditing(null);
              setForm({ name: '', code: '', address: '', phone: '', isActive: true });
              setDialogOpen(true);
            }}
          >
            {t('actions.createBranch')}
          </AppButton>
        }
      />

      {items.length === 0 ? (
        <EmptyState title={t('states.empty')} className="m-4" />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<Branch> tableTestId="branch-table" data={items} columns={cols} rowKey={(b) => b.id} />
          </div>
          {total > 0 && (
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={t('confirm.deleteTitle')}
        description={t('confirm.deleteDescription')}
        confirmText={t('actions.delete')}
        cancelText={t('actions.cancel')}
        variant="danger"
        onConfirm={remove}
        onClose={() => setDeleteTarget(null)}
        loading={submitting}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid={editing ? 'branch-edit-dialog' : 'branch-create-dialog'}>
          <DialogHeader>
            <DialogTitle>{editing ? t('admin:branches.actions.edit') : t('admin:branches.actions.create')}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3">
            <AppInput label={t('admin:branches.fields.name')} required value={form.name || ''} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <AppInput label={t('admin:branches.fields.code')} value={form.code || ''} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
            <AppInput label={t('admin:branches.fields.address')} value={form.address || ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            <AppInput label={t('admin:branches.fields.phone')} value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton variant="ghost" onClick={() => setDialogOpen(false)}>
              {t('common:actions.cancel')}
            </AppButton>
            <AppButton variant="default" loading={submitting} onClick={() => void save()}>
              {editing ? t('common:actions.edit') : t('common:actions.create')}
            </AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BranchesPage;
