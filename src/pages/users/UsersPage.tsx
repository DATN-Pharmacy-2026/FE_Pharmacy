import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle, Eye, KeyRound, MoreHorizontal, Pencil, ShieldCheck, Trash2, Search, SlidersHorizontal } from 'lucide-react';
import { userApi, type AdminUser, type UserMutationPayload } from '../../api/user.api';
import { roleApi } from '@/api/role.api';
import { branchApi, warehouseApi } from '@/services/operation/operation.api';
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
import { getFriendlyRoleName, getUserBranchLabel, getUserPrimaryRoleCode, getUserRoleEntries, isPosLocalUser } from '@utils/admin-display';
import { toVietnameseApiError } from '@utils/api-error';
import { formatDateTime } from '@utils/formatters';
import { useTranslation } from 'react-i18next';

const NONE_VALUE = '__NONE__';
const ALL_VALUE = '__ALL__';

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
  const [selectedRoleCode, setSelectedRoleCode] = useState<string>(ALL_VALUE);
  const [selectedStatus, setSelectedStatus] = useState<string>(ALL_VALUE);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUser | null>(null);
  const [confirmDisable, setConfirmDisable] = useState<AdminUser | null>(null);
  const [roleAssignTarget, setRoleAssignTarget] = useState<AdminUser | null>(null);
  const [roleAssignValue, setRoleAssignValue] = useState<string>('');
  const [resetPasswordTarget, setResetPasswordTarget] = useState<AdminUser | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [metaLoading, setMetaLoading] = useState(false);
  const [form, setForm] = useState<UserMutationPayload>({ fullName: '', email: '', password: '', status: 'ACTIVE' });
  const [roleOptions, setRoleOptions] = useState<{ label: string; value: string }[]>([]);
  const [branchOptions, setBranchOptions] = useState<{ label: string; value: string }[]>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<{ label: string; value: string; branchId?: string }[]>([]);
  const [branchLookup, setBranchLookup] = useState<Map<string, { name?: string; code?: string }>>(new Map());

  const getMutationErrorMessage = useCallback(
    (error: unknown, fallback: string) => toVietnameseApiError(error, fallback),
    [],
  );

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await userApi.list({
        page,
        limit: 20,
        search: query || undefined,
        roleCode: selectedRoleCode !== ALL_VALUE ? selectedRoleCode : undefined,
        status: selectedStatus !== ALL_VALUE ? selectedStatus : undefined,
      });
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
  }, [page, query, selectedRoleCode, selectedStatus, t, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadFormMeta = useCallback(async () => {
    try {
      setMetaLoading(true);
      const [rolesRes, branchesRes, warehousesRes] = await Promise.all([
        roleApi.list({ page: 1, limit: 200 }),
        branchApi.list({ page: 1, limit: 200 }),
        warehouseApi.list({ page: 1, limit: 200 }),
      ]);

      setRoleOptions(
        (rolesRes.items || [])
          .map((role) => ({
            value: role.code || role.id,
            label: `${getFriendlyRoleName(role)} (${role.code || role.id || ''})`,
          }))
          .filter((option) => option.value),
      );

      const nextBranches = (branchesRes.items || []).map((branch) => ({
        value: branch.id,
        label: branch.name ? `${branch.name} (${branch.code || branch.id})` : branch.id,
      }));
      setBranchOptions(nextBranches);
      setBranchLookup(
        new Map(
          (branchesRes.items || []).map((branch) => [
            branch.id,
            { name: branch.name || undefined, code: branch.code || undefined },
          ]),
        ),
      );

      setWarehouseOptions(
        (warehousesRes.items || []).map((warehouse) => ({
          value: warehouse.id,
          branchId: warehouse.branchId,
          label: warehouse.name ? `${warehouse.name} (${warehouse.code || warehouse.id})` : warehouse.id,
        })),
      );
    } catch {
      toast.push(t('admin:common.errors.loadFailed'), 'error');
    } finally {
      setMetaLoading(false);
    }
  }, [t, toast]);

  useEffect(() => {
    void loadFormMeta();
  }, [loadFormMeta]);

  const filteredWarehouseOptions = useMemo(() => {
    if (!form.branchId) return warehouseOptions;
    return warehouseOptions.filter((item) => !item.branchId || item.branchId === form.branchId);
  }, [form.branchId, warehouseOptions]);

  const filterRoleOptions = useMemo(
    () => [{ label: 'Tất cả vai trò', value: ALL_VALUE }, ...roleOptions],
    [roleOptions],
  );

  const filterStatusOptions = useMemo(
    () => [
      { label: 'Tất cả trạng thái', value: ALL_VALUE },
      { label: t('common:status.ACTIVE'), value: 'ACTIVE' },
      { label: t('common:status.INACTIVE'), value: 'INACTIVE' },
    ],
    [t],
  );

  useEffect(() => {
    if (!form.warehouseId) return;
    const found = filteredWarehouseOptions.some((item) => item.value === form.warehouseId);
    if (!found) {
      setForm((prev) => ({ ...prev, warehouseId: undefined }));
    }
  }, [filteredWarehouseOptions, form.warehouseId]);

  const submit = useCallback(async () => {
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
      toast.push(getMutationErrorMessage(e, t('common:states.failure')), 'error');
    } finally {
      setSubmitting(false);
    }
  }, [editing, form, getMutationErrorMessage, load, t, toast]);

  const performMutation = useCallback(async (id: string, action: () => Promise<unknown>, success: string) => {
    try {
      setActionLoadingId(id);
      await action();
      toast.push(success, 'success');
      await load();
    } catch (e: any) {
      toast.push(getMutationErrorMessage(e, t('common:states.failure')), 'error');
    } finally {
      setActionLoadingId(null);
    }
  }, [getMutationErrorMessage, load, t, toast]);

  const openAssignRoleDialog = useCallback((user: AdminUser) => {
    setRoleAssignTarget(user);
    setRoleAssignValue(getUserPrimaryRoleCode(user) || user.roleCode || '');
  }, []);

  const submitAssignRole = useCallback(async () => {
    if (!roleAssignTarget || !roleAssignValue) {
      toast.push('Vui lòng chọn vai trò.', 'error');
      return;
    }
    await performMutation(
      roleAssignTarget.id,
      () => userApi.assignRole(roleAssignTarget.id, undefined, roleAssignValue),
      t('admin:users.messages.assignRoleSuccess'),
    );
    setRoleAssignTarget(null);
    setRoleAssignValue('');
  }, [performMutation, roleAssignTarget, roleAssignValue, t, toast]);

  const openResetPasswordDialog = useCallback((user: AdminUser) => {
    setResetPasswordTarget(user);
    setResetPasswordValue('');
  }, []);

  const submitResetPassword = useCallback(async () => {
    if (!resetPasswordTarget) return;
    if (resetPasswordValue && resetPasswordValue.length < 6) {
      toast.push('Mật khẩu mới phải có ít nhất 6 ký tự.', 'error');
      return;
    }
    await performMutation(
      resetPasswordTarget.id,
      () => userApi.resetPassword(
        resetPasswordTarget.id,
        resetPasswordValue ? { newPassword: resetPasswordValue } : {},
      ),
      t('admin:users.messages.resetPasswordSuccess'),
    );
    setResetPasswordTarget(null);
    setResetPasswordValue('');
  }, [performMutation, resetPasswordTarget, resetPasswordValue, t, toast]);

  const statusBadge = useCallback((u: AdminUser) => {
    const inactive = u.isActive === false || u.status === 'INACTIVE';
    return (
      <AppBadge className={inactive ? 'bg-red-100 text-red-700 border-red-200' : 'bg-green-100 text-green-700 border-green-200'}>
        {inactive ? t('common:status.INACTIVE') : t('common:status.ACTIVE')}
      </AppBadge>
    );
  }, [t]);

  const cols = useMemo<AppTableColumn<AdminUser>[]>(() => [
    {
      header: t('common:labels.name'),
      cell: (u) => (
        <div className="space-y-1">
          <div className="font-medium text-foreground">{u.fullName || u.name || u.username || '-'}</div>
          {isPosLocalUser(u) ? <div className="text-xs text-muted-foreground">Tạo nhanh từ POS</div> : null}
        </div>
      ),
    },
    {
      header: t('admin:users.fields.email'),
      cell: (u) => (
        <div className="flex flex-wrap items-center gap-2">
          <span>{u.email || '-'}</span>
          {isPosLocalUser(u) ? <AppBadge className="border-amber-200 bg-amber-50 text-amber-700">Khách POS</AppBadge> : null}
        </div>
      ),
    },
    { header: t('admin:users.fields.phone'), cell: (u) => u.phone || '-' },
    {
      header: t('admin:users.fields.role'),
      cell: (u) => {
        const roles = getUserRoleEntries(u);
        if (!roles.length) return <span className="text-muted-foreground">Chưa gán vai trò</span>;
        return (
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <AppBadge key={`${role.code ?? role.name ?? role.label}`} className="border-sky-200 bg-sky-50 text-sky-700">
                {role.label}
              </AppBadge>
            ))}
          </div>
        );
      },
    },
    { header: t('common:labels.branch'), cell: (u) => getUserBranchLabel(u, branchLookup) },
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
              setForm({
                fullName: u.fullName || u.name || '',
                username: u.username,
                email: u.email,
                phone: u.phone,
                roleCode: getUserPrimaryRoleCode(u) || u.roleCode,
                branchId: u.branchId,
                warehouseId: u.warehouseId,
                status: u.status || (u.isActive === false ? 'INACTIVE' : 'ACTIVE'),
                isActive: u.isActive,
              });
              setFormOpen(true);
              void loadFormMeta();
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
                  onClick={() => performMutation(u.id, () => userApi.setActive(u.id, true), t('admin:users.messages.updateSuccess'))}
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
                onClick={() => openResetPasswordDialog(u)}
              >
                <KeyRound size={14} className="mr-2" />
                {t('admin:users.actions.resetPassword')}
              </DropdownMenuItem>
              <DropdownMenuItem
                data-testid="user-row-action-assign-role"
                onClick={() => openAssignRoleDialog(u)}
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
  ], [branchLookup, loadFormMeta, openAssignRoleDialog, openResetPasswordDialog, performMutation, statusBadge, t, toast]);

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
              void loadFormMeta();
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
            <div className="min-w-[220px]">
              <AppSelect
                value={selectedRoleCode}
                onValueChange={(value) => {
                  setPage(1);
                  setSelectedRoleCode(value);
                }}
                options={filterRoleOptions}
                placeholder="Lọc theo vai trò"
              />
            </div>
            <div className="min-w-[220px]">
              <AppSelect
                value={selectedStatus}
                onValueChange={(value) => {
                  setPage(1);
                  setSelectedStatus(value);
                }}
                options={filterStatusOptions}
                placeholder="Lọc theo trạng thái"
              />
            </div>
            <AppButton
              onClick={() => {
                setPage(1);
                void load();
              }}
            >
              {t('common:actions.search')}
            </AppButton>
            <AppButton
              variant="ghost"
              onClick={() => {
                setQuery('');
                setSelectedRoleCode(ALL_VALUE);
                setSelectedStatus(ALL_VALUE);
                setPage(1);
              }}
            >
              Xóa lọc
            </AppButton>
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
          {total > 0 ? (
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          ) : null}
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
            {!editing ? <AppInput label={t('admin:users.fields.password')} type="password" value={form.password || ''} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} /> : null}
            <AppSelect
              label={t('admin:users.fields.roleCode')}
              value={form.roleCode || undefined}
              onValueChange={(value) => setForm((p) => ({ ...p, roleCode: value }))}
              options={roleOptions}
              placeholder={metaLoading ? 'Đang tải vai trò...' : 'Chọn vai trò'}
              disabled={metaLoading}
            />
            <AppSelect
              label={t('admin:users.fields.branchId')}
              value={form.branchId || NONE_VALUE}
              onValueChange={(value) => setForm((p) => ({ ...p, branchId: value === NONE_VALUE ? undefined : value }))}
              options={[{ label: 'Không chọn', value: NONE_VALUE }, ...branchOptions]}
              placeholder={metaLoading ? 'Đang tải chi nhánh...' : 'Chọn chi nhánh'}
              disabled={metaLoading}
            />
            <AppSelect
              label={t('admin:users.fields.warehouseId')}
              value={form.warehouseId || NONE_VALUE}
              onValueChange={(value) => setForm((p) => ({ ...p, warehouseId: value === NONE_VALUE ? undefined : value }))}
              options={[{ label: 'Không chọn', value: NONE_VALUE }, ...filteredWarehouseOptions.map(({ label, value }) => ({ label, value }))]}
              placeholder={metaLoading ? 'Đang tải kho...' : 'Chọn kho'}
              disabled={metaLoading}
            />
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

      <Dialog
        open={Boolean(roleAssignTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRoleAssignTarget(null);
            setRoleAssignValue('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin:users.actions.assignRole')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm text-muted-foreground">
              {roleAssignTarget ? `Tài khoản: ${roleAssignTarget.fullName || roleAssignTarget.email || roleAssignTarget.username}` : ''}
            </div>
            <AppSelect
              label={t('admin:users.fields.roleCode')}
              value={roleAssignValue || undefined}
              onValueChange={setRoleAssignValue}
              options={roleOptions}
              placeholder={metaLoading ? 'Đang tải vai trò...' : 'Chọn vai trò'}
              disabled={metaLoading}
              required
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton
              variant="ghost"
              onClick={() => {
                setRoleAssignTarget(null);
                setRoleAssignValue('');
              }}
            >
              {t('common:actions.cancel')}
            </AppButton>
            <AppButton
              loading={Boolean(roleAssignTarget && actionLoadingId === roleAssignTarget.id)}
              onClick={() => void submitAssignRole()}
            >
              {t('admin:users.actions.assignRole')}
            </AppButton>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(resetPasswordTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordTarget(null);
            setResetPasswordValue('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin:users.actions.resetPassword')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="text-sm text-muted-foreground">
              {resetPasswordTarget ? `Tài khoản: ${resetPasswordTarget.fullName || resetPasswordTarget.email || resetPasswordTarget.username}` : ''}
            </div>
            <AppInput
              label="Mật khẩu mới"
              type="password"
              value={resetPasswordValue}
              onChange={(e) => setResetPasswordValue(e.target.value)}
              placeholder="Để trống để dùng mật khẩu mặc định"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton
              variant="ghost"
              onClick={() => {
                setResetPasswordTarget(null);
                setResetPasswordValue('');
              }}
            >
              {t('common:actions.cancel')}
            </AppButton>
            <AppButton
              loading={Boolean(resetPasswordTarget && actionLoadingId === resetPasswordTarget.id)}
              onClick={() => void submitResetPassword()}
            >
              {t('admin:users.actions.resetPassword')}
            </AppButton>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const target = confirmDelete;
          setConfirmDelete(null);
          await performMutation(target.id, () => userApi.remove(target.id), t('admin:users.messages.deleteSuccess'));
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
        onConfirm={async () => {
          if (!confirmDisable) return;
          const target = confirmDisable;
          setConfirmDisable(null);
          await performMutation(target.id, () => userApi.setActive(target.id, false), t('admin:users.messages.updateSuccess'));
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
