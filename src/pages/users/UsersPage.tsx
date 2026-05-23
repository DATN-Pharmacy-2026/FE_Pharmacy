import React, { useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle, Eye, KeyRound, MoreHorizontal, Pencil, ShieldCheck, Trash2, Search, SlidersHorizontal } from 'lucide-react';
import { userApi, type AdminUser, type UserMutationPayload } from '../../api/user.api';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppIconButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  RowActions,
  AppSelect,
  AppTable,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  type AppTableColumn,
} from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useToast } from '@stores/toast.store';
import { formatDateTime } from '@utils/formatters';
import { useTranslation } from 'react-i18next';

const unsupported = 'Chuc nang chua ho tro trong demo.';
const failed = 'Thao tac that bai. Vui long thu lai.';

const UsersPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const toast = useToast();
  const [items, setItems] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUser | null>(null);
  const [confirmDisable, setConfirmDisable] = useState<AdminUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<UserMutationPayload>({ fullName: '', email: '', password: '', status: 'ACTIVE' });

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await userApi.list({ page, limit: 20, search: query || undefined });
      setItems(res.items);
      setTotalPages(res.meta.totalPages);
      setTotal(res.meta.total);
    } catch {
      setError(t('admin:common.errors.server'));
      toast.push(t('admin:common.errors.server'), 'error');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const submit = async () => {
    if (!form.email || !String(form.email).includes('@') || !(form.fullName || form.name)) {
      toast.push('Du lieu khong hop le. Vui long kiem tra lai.', 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await userApi.update(editing.id, form);
        toast.push('Cap nhat nguoi dung thanh cong.', 'success');
      } else {
        await userApi.create(form);
        toast.push('Tao nguoi dung thanh cong.', 'success');
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      toast.push(e?.response?.status === 404 || e?.response?.status === 405 ? unsupported : failed, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const performUnsupportedAware = async (id: string, action: () => Promise<unknown>, success: string) => {
    try {
      setActionLoadingId(id);
      await action();
      toast.push(success, 'success');
      await load();
    } catch (e: any) {
      toast.push(e?.response?.status === 404 || e?.response?.status === 405 ? unsupported : failed, 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const statusBadge = (u: AdminUser) => {
    const inactive = u.isActive === false || u.status === 'INACTIVE';
    return (
      <AppBadge className={inactive ? 'bg-red-100 text-red-700 border-red-200' : 'bg-green-100 text-green-700 border-green-200'}>
        {inactive ? 'INACTIVE' : 'ACTIVE'}
      </AppBadge>
    );
  };

  const cols = useMemo<AppTableColumn<AdminUser>[]>(() => [
    { header: 'Ten', cell: (u) => u.fullName || u.name || u.username || '-' },
    { header: 'Email', cell: (u) => u.email || '-' },
    { header: 'Dien thoai', cell: (u) => u.phone || '-' },
    { header: 'Vai tro', cell: (u) => u.role || u.roleCode || '-' },
    { header: 'Chi nhanh', cell: (u) => u.branchId || '-' },
    { header: 'Trang thai', cell: statusBadge },
    { header: 'Ngay tao', cell: (u) => formatDateTime(u.createdAt) },
    {
      id: 'actions',
      header: 'Thao tac',
      className: 'text-right',
      cell: (u) => (
        <RowActions className="whitespace-nowrap">
          <AppIconButton
            data-testid="user-row-action-view"
            variant="view"
            icon={<Eye size={16} />}
            onClick={() => toast.push('Xem chi tiet chua ho tro trong demo.', 'info')}
            aria-label="Xem"
            title="Xem"
          />
          <AppIconButton
            data-testid="user-row-action-edit"
            variant="edit"
            icon={<Pencil size={16} />}
            onClick={() => {
              setEditing(u);
              setForm({ ...u, fullName: u.fullName || u.name, status: u.status || (u.isActive === false ? 'INACTIVE' : 'ACTIVE') });
              setFormOpen(true);
            }}
            aria-label="Sua"
            title="Sua"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <AppIconButton variant="more" icon={<MoreHorizontal size={16} />} aria-label="Thao tac" title="Thao tac" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 bg-white">
              <DropdownMenuItem
                data-testid="user-row-action-view"
                onClick={() => toast.push('Xem chi tiet chua ho tro trong demo.', 'info')}
              >
                <Eye size={14} className="mr-2" />
                Xem
              </DropdownMenuItem>
              {u.isActive === false || u.status === 'INACTIVE' ? (
                <DropdownMenuItem
                  data-testid="user-row-action-enable"
                  onClick={() => performUnsupportedAware(u.id, () => userApi.setActive(u.id, true), 'Cap nhat nguoi dung thanh cong.')}
                >
                  <CheckCircle size={14} className="mr-2" />
                  Kich hoat
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem data-testid="user-row-action-disable" onClick={() => setConfirmDisable(u)}>
                  <Ban size={14} className="mr-2" />
                  Vo hieu hoa
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                data-testid="user-row-action-reset-password"
                onClick={() => performUnsupportedAware(u.id, () => userApi.resetPassword(u.id), 'Dat lai mat khau thanh cong.')}
              >
                <KeyRound size={14} className="mr-2" />
                Dat lai mat khau
              </DropdownMenuItem>
              <DropdownMenuItem
                data-testid="user-row-action-assign-role"
                onClick={() => performUnsupportedAware(u.id, () => userApi.assignRole(u.id, undefined, u.roleCode || 'ADMIN'), 'Gan vai tro thanh cong.')}
              >
                <ShieldCheck size={14} className="mr-2" />
                Gan vai tro
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="user-row-action-delete" className="text-red-600" onClick={() => setConfirmDelete(u)}>
                <Trash2 size={14} className="mr-2" />
                Xoa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </RowActions>
      ),
    },
  ], [actionLoadingId, toast]);

  return (
    <div data-testid="admin-users-page" className="space-y-4">
      <AppPageHeader
        title={t('admin:users.title')}
        description={t('admin:users.description')}
        actions={
          <AppButton
            data-testid="user-create-button"
            onClick={() => {
              setEditing(null);
              setForm({ fullName: '', email: '', password: '', status: 'ACTIVE' });
              setFormOpen(true);
            }}
          >
            {t('common:actions.create')}
          </AppButton>
        }
      />

      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Bộ lọc</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[280px]">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Tìm theo email/tên/username..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <AppButton onClick={() => void load()}>{t('common:actions.search')}</AppButton>
          </div>
        </div>
      </AppCard>

      {error && !loading ? (
        <ErrorState message={error} retry={() => void load()} />
      ) : !loading && items.length === 0 ? (
        <EmptyState title={t('admin:users.empty')} description={t('admin:users.emptyFiltered')} />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable
              tableTestId="user-table"
              columns={cols}
              data={items}
              rowKey={(u) => u.id}
              loading={loading}
              className="[&_[data-slot=table]]:min-w-[1320px] [&_tbody_tr:nth-child(even)]:bg-muted/20"
            />
          </div>
          {total > 0 && (
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Cap nhat nguoi dung' : 'Tao nguoi dung'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3">
            <AppInput label="Ho ten" value={form.fullName || form.name || ''} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} required />
            <AppInput label="Email" value={form.email || ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} disabled={Boolean(editing)} required />
            <AppInput label="Dien thoai" value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            {!editing && <AppInput label="Password" type="password" value={form.password || ''} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />}
            <AppInput label="Role code" value={form.roleCode || ''} onChange={(e) => setForm((p) => ({ ...p, roleCode: e.target.value }))} />
            <AppInput label="Branch ID" value={form.branchId || ''} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))} />
            <AppInput label="Warehouse ID" value={form.warehouseId || ''} onChange={(e) => setForm((p) => ({ ...p, warehouseId: e.target.value }))} />
            <AppSelect
              label="Trang thai"
              value={form.status || 'ACTIVE'}
              onValueChange={(value) => setForm((p) => ({ ...p, status: value, isActive: value === 'ACTIVE' }))}
              options={[
                { label: 'ACTIVE', value: 'ACTIVE' },
                { label: 'INACTIVE', value: 'INACTIVE' },
              ]}
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton variant="ghost" onClick={() => setFormOpen(false)}>
              Huy
            </AppButton>
            <AppButton loading={submitting} onClick={() => void submit()}>
              {editing ? 'Cap nhat' : 'Tao moi'}
            </AppButton>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) void performUnsupportedAware(confirmDelete.id, () => userApi.remove(confirmDelete.id), 'Xoa thanh cong.');
        }}
        title="Xoa nguoi dung"
        description="Ban co chac muon xoa nguoi dung nay?"
        confirmText="Xoa"
        cancelText="Huy"
        variant="danger"
        loading={Boolean(confirmDelete && actionLoadingId === confirmDelete.id)}
      />
      <ConfirmDialog
        isOpen={Boolean(confirmDisable)}
        onClose={() => setConfirmDisable(null)}
        onConfirm={() => {
          if (confirmDisable) void performUnsupportedAware(confirmDisable.id, () => userApi.setActive(confirmDisable.id, false), 'Cap nhat nguoi dung thanh cong.');
        }}
        title="Vo hieu hoa nguoi dung"
        description="Ban co chac muon vo hieu hoa nguoi dung nay?"
        confirmText="Xac nhan"
        cancelText="Huy"
        variant="danger"
        loading={Boolean(confirmDisable && actionLoadingId === confirmDisable.id)}
      />
    </div>
  );
};

export default UsersPage;
