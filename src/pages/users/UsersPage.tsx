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
      toast.push(t('admin:users.messages.invalidData'), 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await userApi.update(editing.id, form);
        toast.push(t('admin:users.messages.updateSuccess'), 'success');
      } else {
        await userApi.create(form);
        toast.push(t('admin:users.messages.createSuccess'), 'success');
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      toast.push(e?.response?.status === 404 || e?.response?.status === 405 ? t('common:states.unavailable') : t('common:states.failure'), 'error');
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
      toast.push(e?.response?.status === 404 || e?.response?.status === 405 ? t('common:states.unavailable') : t('common:states.failure'), 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const statusBadge = (u: AdminUser) => {
    const inactive = u.isActive === false || u.status === 'INACTIVE';
    return (
      <AppBadge className={inactive ? 'bg-red-100 text-red-700 border-red-200' : 'bg-green-100 text-green-700 border-green-200'}>
        {inactive ? t('common:status.INACTIVE') : t('common:status.ACTIVE')}
      </AppBadge>
    );
  };

  const cols = useMemo<AppTableColumn<AdminUser>[]>(() => [
    { header: t('common:labels.name'), cell: (u) => u.fullName || u.name || u.username || '-' },
    { header: t('admin:users.fields.email'), cell: (u) => u.email || '-' },
    { header: t('admin:users.fields.phone'), cell: (u) => u.phone || '-' },
    { header: t('admin:users.fields.role'), cell: (u) => u.role || u.roleCode || '-' },
    { header: t('common:labels.branch'), cell: (u) => u.branchId || '-' },
    { header: t('common:labels.status'), cell: statusBadge },
    { header: t('common:labels.created'), cell: (u) => formatDateTime(u.createdAt) },
    {
      id: 'actions',
      header: t('common:labels.actions'),
      className: 'text-right',
      cell: (u) => (
        <RowActions className="whitespace-nowrap">
          <AppIconButton
            data-testid="user-row-action-view"
            variant="view"
            icon={<Eye size={16} />}
            onClick={() => toast.push(t('admin:users.messages.viewNotSupported'), 'info')}
            aria-label={t('common:actions.view')}
            title={t('common:actions.view')}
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
            aria-label={t('common:actions.edit')}
            title={t('common:actions.edit')}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <AppIconButton variant="more" icon={<MoreHorizontal size={16} />} aria-label={t('common:labels.actions')} title={t('common:labels.actions')} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 bg-white">
              <DropdownMenuItem
                data-testid="user-row-action-view"
                onClick={() => toast.push(t('admin:users.messages.viewNotSupported'), 'info')}
              >
                <Eye size={14} className="mr-2" />
                {t('common:actions.view')}
              </DropdownMenuItem>
              {u.isActive === false || u.status === 'INACTIVE' ? (
                <DropdownMenuItem
                  data-testid="user-row-action-enable"
                  onClick={() => performUnsupportedAware(u.id, () => userApi.setActive(u.id, true), t('admin:users.messages.updateSuccess'))}
                >
                  <CheckCircle size={14} className="mr-2" />
                  {t('admin:users.actions.activate')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem data-testid="user-row-action-disable" onClick={() => setConfirmDisable(u)}>
                  <Ban size={14} className="mr-2" />
                  {t('admin:users.actions.disable')}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                data-testid="user-row-action-reset-password"
                onClick={() => performUnsupportedAware(u.id, () => userApi.resetPassword(u.id), t('admin:users.messages.resetPasswordSuccess'))}
              >
                <KeyRound size={14} className="mr-2" />
                {t('admin:users.actions.resetPassword')}
              </DropdownMenuItem>
              <DropdownMenuItem
                data-testid="user-row-action-assign-role"
                onClick={() => performUnsupportedAware(u.id, () => userApi.assignRole(u.id, undefined, u.roleCode || 'ADMIN'), t('admin:users.messages.assignRoleSuccess'))}
              >
                <ShieldCheck size={14} className="mr-2" />
                {t('admin:users.actions.assignRole')}
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="user-row-action-delete" className="text-red-600" onClick={() => setConfirmDelete(u)}>
                <Trash2 size={14} className="mr-2" />
                {t('common:actions.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </RowActions>
      ),
    },
  ], [toast, t]);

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
            <span className="text-sm font-semibold text-foreground">{t('admin:users.filterTitle')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[280px]">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder={t('admin:users.searchPlaceholder')}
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
            <DialogTitle>{editing ? t('admin:users.actions.edit') : t('admin:users.actions.create')}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3">
            <AppInput label={t('common:labels.name')} value={form.fullName || form.name || ''} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} required />
            <AppInput label={t('admin:users.fields.email')} value={form.email || ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} disabled={Boolean(editing)} required />
            <AppInput label={t('admin:users.fields.phone')} value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            {!editing && <AppInput label={t('admin:users.fields.password')} type="password" value={form.password || ''} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />}
            <AppInput label={t('admin:users.fields.roleCode')} value={form.roleCode || ''} onChange={(e) => setForm((p) => ({ ...p, roleCode: e.target.value }))} />
            <AppInput label={t('admin:users.fields.branchId')} value={form.branchId || ''} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))} />
            <AppInput label={t('admin:users.fields.warehouseId')} value={form.warehouseId || ''} onChange={(e) => setForm((p) => ({ ...p, warehouseId: e.target.value }))} />
            <AppSelect
              label={t('common:labels.status')}
              value={form.status || 'ACTIVE'}
              onValueChange={(value) => setForm((p) => ({ ...p, status: value, isActive: value === 'ACTIVE' }))}
              options={[
                { label: t('common:status.ACTIVE'), value: 'ACTIVE' },
                { label: t('common:status.INACTIVE'), value: 'INACTIVE' },
              ]}
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton variant="ghost" onClick={() => setFormOpen(false)}>
              {t('common:actions.cancel')}
            </AppButton>
            <AppButton loading={submitting} onClick={() => void submit()}>
              {editing ? t('common:actions.edit') : t('common:actions.create')}
            </AppButton>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) void performUnsupportedAware(confirmDelete.id, () => userApi.remove(confirmDelete.id), t('admin:users.messages.deleteSuccess'));
        }}
        title={t('admin:users.deleteTitle')}
        description={t('admin:users.deleteConfirm')}
        confirmText={t('common:actions.delete')}
        cancelText={t('common:actions.cancel')}
        variant="danger"
        loading={Boolean(confirmDelete && actionLoadingId === confirmDelete.id)}
      />
      <ConfirmDialog
        isOpen={Boolean(confirmDisable)}
        onClose={() => setConfirmDisable(null)}
        onConfirm={() => {
          if (confirmDisable) void performUnsupportedAware(confirmDisable.id, () => userApi.setActive(confirmDisable.id, false), t('admin:users.messages.updateSuccess'));
        }}
        title={t('admin:users.actions.disable')}
        description={t('admin:users.confirmDisable')}
        confirmText={t('common:actions.confirm')}
        cancelText={t('common:actions.cancel')}
        variant="danger"
        loading={Boolean(confirmDisable && actionLoadingId === confirmDisable.id)}
      />
    </div>
  );
};

export default UsersPage;
