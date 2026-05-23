import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { branchApi, warehouseApi } from '@services/operation/operation.api';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppSelect,
  AppTable,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  RowActions,
  StatusBadge,
  type AppTableColumn,
} from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Warehouse, WarehouseMutationPayload } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { useToast } from '@stores/toast.store';

const resolveWarehouseType = (warehouse: Warehouse): string => {
  const code = (warehouse.code || '').toUpperCase();
  if (code.startsWith('MAIN') || code.startsWith('DC')) return 'MAIN';
  if (code.startsWith('BR') || code.startsWith('STORE')) return 'BRANCH';
  return 'STANDARD';
};

const renderWarehouseTypeBadge = (warehouse: Warehouse) => {
  const typeVal = resolveWarehouseType(warehouse);
  if (typeVal === 'MAIN') return <AppBadge className='bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'>MAIN</AppBadge>;
  if (typeVal === 'BRANCH') return <AppBadge className='bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25'>BRANCH</AppBadge>;
  return <AppBadge className='bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/25'>STANDARD</AppBadge>;
};

const WarehousesPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const toast = useToast();
  const { selectedBranchId, setSelectedBranch } = useBranchContext();
  const [items, setItems] = useState<Warehouse[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [branchOptions, setBranchOptions] = useState<{ value: string; label: string }[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState<WarehouseMutationPayload>({
    name: '',
    code: '',
    branchId: '',
    address: '',
    location: '',
    isActive: true,
  });

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await warehouseApi.list({ page, limit: 20 });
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

  useEffect(() => {
    void load();
  }, [page]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await branchApi.list({ page: 1, limit: 100 });
        setBranchOptions(res.items.map((b) => ({ value: b.id, label: b.name })));
      } catch (err) {
        console.error(err);
      }
    };
    void fetchBranches();
  }, []);

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await warehouseApi.remove(deleteTarget.id);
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
    if (!form.name?.trim() || !form.branchId) {
      toast.push(t('admin:common.errors.saveFailed'), 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await warehouseApi.update(editing.id, form);
        toast.push(t('admin:common.success.updated'), 'success');
      } else {
        await warehouseApi.create(form);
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

  const setSelectedWarehouse = (id: string) => {
    localStorage.setItem('pharmacy_warehouse_context_id', id);
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesBranch = !selectedBranchId || item.branchId === selectedBranchId;
      const matchesSearch = !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.code || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesBranch && matchesSearch;
    });
  }, [items, selectedBranchId, searchQuery]);

  const cols: AppTableColumn<Warehouse>[] = [
    { header: t('labels.warehouseName'), cell: (w) => w.name },
    { header: t('labels.code'), cell: (w) => w.code || '-' },
    { header: t('labels.type'), cell: (w) => renderWarehouseTypeBadge(w) },
    { header: t('labels.branch'), cell: (w) => (w as any).branch?.name || '-' },
    { header: t('labels.status'), cell: (w) => <StatusBadge status={w.isActive === false ? 'inactive' : 'active'} /> },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (w) => (
        <RowActions>
          <AppIconButton
            variant='edit'
            icon={<Pencil size={16} />}
            onClick={() => {
              setEditing(w);
              setForm({
                name: w.name,
                code: w.code || '',
                branchId: w.branchId || '',
                address: w.address || '',
                location: w.location || '',
                isActive: w.isActive !== false,
              });
              setDialogOpen(true);
            }}
            title={t('actions.edit')}
          />
          <AppIconButton variant='delete' icon={<Trash2 size={16} />} onClick={() => setDeleteTarget(w)} title={t('actions.delete')} />
          <AppIconButton
            variant='success'
            icon={<Check size={16} />}
            onClick={() => {
              setSelectedWarehouse(w.id);
              toast.push(t('common:actions.selectWarehouse'), 'success');
            }}
            title={t('actions.selectWarehouse')}
          />
        </RowActions>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant='table' />;
  if (error) return <ErrorState title={t('pages.warehouses')} message={error} retry={load} />;

  return (
    <div data-testid='warehouse-page' className='space-y-4'>
      <AppPageHeader
        title={t('pages.warehouses')}
        description={t('admin:warehouses.description')}
        actions={
          <AppButton
            variant='default'
            onClick={() => {
              setEditing(null);
              setForm({ name: '', code: '', branchId: '', address: '', location: '', isActive: true });
              setDialogOpen(true);
            }}
          >
            {t('actions.createWarehouse')}
          </AppButton>
        }
      />

      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>{t('admin:warehouses.filterTitle')}</span>
          </div>
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            <AppSelect
              label={t('admin:warehouses.branchContext')}
              options={[{ value: 'ALL', label: t('admin:warehouses.allBranches') }, ...branchOptions]}
              value={selectedBranchId || 'ALL'}
              onValueChange={(val) => {
                void setSelectedBranch(val === 'ALL' ? null : val);
              }}
            />
            <AppInput
              label={t('admin:warehouses.warehouseContext')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('admin:warehouses.searchPlaceholder')}
            />
          </div>
        </div>
      </AppCard>

      {filteredItems.length === 0 ? (
        <EmptyState title={t('states.empty')} className='m-4' />
      ) : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'>
            <AppTable<Warehouse> tableTestId='warehouse-table' columns={cols} data={filteredItems} rowKey={(w) => w.id} />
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
        variant='danger'
        onConfirm={remove}
        onClose={() => setDeleteTarget(null)}
        loading={submitting}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid={editing ? 'warehouse-edit-dialog' : 'warehouse-create-dialog'}>
          <DialogHeader>
            <DialogTitle>{editing ? t('admin:warehouses.actions.edit') : t('admin:warehouses.actions.create')}</DialogTitle>
          </DialogHeader>
          <div className='grid grid-cols-1 gap-3'>
            <AppInput label={t('admin:warehouses.fields.name')} required value={form.name || ''} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <AppInput label={t('admin:warehouses.fields.code')} value={form.code || ''} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
            <AppSelect
              label={t('admin:warehouses.fields.branch')}
              placeholder={t('common:actions.selectBranch')}
              options={branchOptions}
              value={form.branchId}
              onValueChange={(value) => setForm((p) => ({ ...p, branchId: value }))}
            />
            <AppInput label={t('admin:warehouses.fields.address')} value={form.address || ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
            <AppInput label={t('admin:warehouses.fields.location')} value={form.location || ''} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} />
          </div>
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setDialogOpen(false)}>
              {t('common:actions.cancel')}
            </AppButton>
            <AppButton variant='default' loading={submitting} onClick={() => void save()}>
              {editing ? t('common:actions.edit') : t('common:actions.create')}
            </AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WarehousesPage;
