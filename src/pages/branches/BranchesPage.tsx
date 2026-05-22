import React, { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { branchApi } from '@services/operation/operation.api';
import { AppButton, AppCard, AppInput, AppPageHeader, AppPagination, AppTable, ConfirmDialog, EmptyState, ErrorState, LoadingState, RowActionButton, StatusBadge, type AppTableColumn } from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Branch, BranchMutationPayload } from '@services/operation/operation.types';
import { useBranchContext } from '@hooks/useBranchContext';
import { useToast } from '@stores/toast.store';
import { toVietnameseApiError } from '@utils/api-error';
import { VN_PROVINCES } from '../../data/vn-address';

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
  const [provinceCode, setProvinceCode] = useState('');
  const [wardCode, setWardCode] = useState('');
  const [addressLine, setAddressLine] = useState('');

  const selectedProvince = useMemo(() => VN_PROVINCES.find((p) => p.code === provinceCode), [provinceCode]);
  const wardOptions = selectedProvince?.wards || [];
  const selectedWard = wardOptions.find((w) => w.code === wardCode);

  const fullAddress = useMemo(() => {
    const segments = [addressLine, selectedWard?.name, selectedProvince?.name].filter(Boolean);
    return segments.join(', ');
  }, [addressLine, selectedWard, selectedProvince]);

  const load = async () => {
    try {
      setIsLoading(true);
      const res = await branchApi.list({ page, limit: 20 });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch (e: any) {
      setError(toVietnameseApiError(e, t('states.unavailable')));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const remove = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await branchApi.remove(deleteTarget.id);
      toast.push('Xóa thành công.', 'success');
      setDeleteTarget(null);
      await load();
    } catch (e: any) {
      toast.push(toVietnameseApiError(e, 'Thao tác thất bại. Vui lòng thử lại.'), 'error');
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
      const payload = { ...form, address: fullAddress || form.address };
      if (editing) {
        await branchApi.update(editing.id, payload);
        toast.push('Cập nhật thành công.', 'success');
      } else {
        await branchApi.create(payload);
        toast.push('Tạo mới thành công.', 'success');
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      toast.push(toVietnameseApiError(e, 'Thao tác thất bại. Vui lòng thử lại.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const cols: AppTableColumn<Branch>[] = [
    { header: t('labels.branchName'), cell: (b) => b.name },
    { header: t('labels.code'), cell: (b) => b.code || '-' },
    { header: 'Địa chỉ', cell: (b) => b.address || '-' },
    { header: t('labels.status'), cell: (b) => <StatusBadge status={b.isActive === false ? 'inactive' : 'active'} /> },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (b) => (
        <div className='flex justify-end gap-2'>
          <RowActionButton
            data-testid='branch-row-action-edit'
            label={t('actions.edit')}
            icon={<Pencil size={16} />}
            onClick={() => {
              setEditing(b);
              setForm({ name: b.name, code: b.code || '', address: b.address || '', phone: b.phone || '', isActive: b.isActive !== false });
              setAddressLine(b.address || '');
              setProvinceCode('');
              setWardCode('');
              setDialogOpen(true);
            }}
          />
          <RowActionButton data-testid='branch-row-action-delete' label={t('actions.delete')} icon={<Trash2 size={16} />} variant='danger' onClick={() => setDeleteTarget(b)} />
          <RowActionButton
            data-testid='branch-row-action-select'
            label={t('actions.selectBranch')}
            icon={<Check size={16} />}
            variant='success'
            onClick={() => {
              setSelectedBranch(b.id);
              toast.push('Đã chọn chi nhánh.', 'success');
            }}
          />
        </div>
      ),
    },
  ];

  if (isLoading) return <LoadingState variant='table' />;
  if (error) return <ErrorState title={t('pages.branches')} message={error} retry={load} />;

  return (
    <div data-testid='admin-branches-page' className='space-y-4'>
      <AppPageHeader
        title={t('pages.branches')}
        description='Quản lý danh sách chi nhánh và chọn chi nhánh làm việc.'
        actions={<AppButton data-testid='branch-create-button' onClick={() => { setEditing(null); setForm({ name: '', code: '', address: '', phone: '', isActive: true }); setAddressLine(''); setProvinceCode(''); setWardCode(''); setDialogOpen(true); }}>{t('actions.createBranch')}</AppButton>}
      />
      <AppCard noPadding>
        {items.length === 0 ? <EmptyState title={t('states.empty')} className='m-4' /> : <>
          <AppTable<Branch> tableTestId='admin-branch-table' data={items} columns={cols} rowKey={(b) => b.id} />
          <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
        </>}
      </AppCard>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('confirm.deleteTitle')} description={t('confirm.deleteDescription')} confirmText={t('actions.delete')} cancelText={t('actions.cancel')} variant='danger' onConfirm={remove} onClose={() => setDeleteTarget(null)} loading={submitting} />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid={editing ? 'branch-edit-dialog' : 'branch-create-dialog'}>
          <DialogHeader><DialogTitle>{editing ? 'Cập nhật chi nhánh' : 'Tạo chi nhánh'}</DialogTitle></DialogHeader>
          <div className='grid grid-cols-1 gap-3'>
            <AppInput label='Tên' required value={form.name || ''} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            <AppInput label='Mã' value={form.code || ''} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} />
            <AppInput label='Số điện thoại' value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />

            <div className='space-y-1'>
              <label className='text-sm font-medium'>Tỉnh / Thành phố</label>
              <select className='h-10 w-full rounded border px-3' value={provinceCode} onChange={(e) => { setProvinceCode(e.target.value); setWardCode(''); }}>
                <option value=''>Chọn tỉnh / thành phố</option>
                {VN_PROVINCES.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
              </select>
            </div>

            <div className='space-y-1'>
              <label className='text-sm font-medium'>Phường / Xã</label>
              <select className='h-10 w-full rounded border px-3' value={wardCode} onChange={(e) => setWardCode(e.target.value)} disabled={!provinceCode}>
                <option value=''>Chọn phường / xã</option>
                {wardOptions.map((w) => <option key={w.code} value={w.code}>{w.name}</option>)}
              </select>
            </div>

            <AppInput label='Địa chỉ chi tiết' value={addressLine} onChange={(e) => setAddressLine(e.target.value)} />
            <AppInput label='Địa chỉ đầy đủ' value={fullAddress || form.address || ''} readOnly />
          </div>
          <div className='mt-4 flex justify-end gap-2'>
            <AppButton variant='ghost' onClick={() => setDialogOpen(false)}>Hủy</AppButton>
            <AppButton loading={submitting} onClick={() => void save()}>{editing ? 'Cập nhật' : 'Tạo mới'}</AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BranchesPage;
