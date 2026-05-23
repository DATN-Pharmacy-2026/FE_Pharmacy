import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import {
  ActionIconButton,
  AppButton,
  AppInput,
  AppPageHeader,
  AppSelect,
  AppTable,
  type AppTableColumn,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import { roleApi, type AdminPermission, type AdminRole } from '@/api/role.api';
import { useToast } from '@stores/toast.store';
import { getErrorMessage } from '@utils/formatters';

type RoleScope = 'SYSTEM' | 'BRANCH' | 'WAREHOUSE';

const scopeOptions = (t: (key: string) => string) => [
  { value: 'SYSTEM', label: t('admin:roles.scopes.SYSTEM') },
  { value: 'BRANCH', label: t('admin:roles.scopes.BRANCH') },
  { value: 'WAREHOUSE', label: t('admin:roles.scopes.WAREHOUSE') },
];

const formatPermissionGroupLabel = (group: string, t: (key: string, options?: any) => string) => {
  const key = group.toLowerCase();
  const translated = t(`admin:roles.permissionGroups.${key}`, { defaultValue: '' });
  return translated || key.toUpperCase();
};

const toRoleCode = (value: string): string =>
  value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');

const RolesPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const { push } = useToast();

  const [rows, setRows] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<AdminRole | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', description: '', scope: 'SYSTEM' as RoleScope, isSystemRole: false });
  const [isCodeTouched, setIsCodeTouched] = useState(false);

  const [permissionRole, setPermissionRole] = useState<AdminRole | null>(null);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);
  const [isAssigning, setIsAssigning] = useState(false);

  const [deleteRole, setDeleteRole] = useState<AdminRole | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [roleRes, permRes] = await Promise.all([roleApi.list(), roleApi.listPermissions()]);
      setRows(roleRes.items || []);
      setPermissions(permRes || []);
      setError(null);
    } catch {
      setError(t('admin:roles.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditingRole(null);
    setForm({ code: '', name: '', description: '', scope: 'SYSTEM', isSystemRole: false });
    setIsCodeTouched(false);
    setIsFormOpen(true);
  };

  const openEdit = (role: AdminRole) => {
    setEditingRole(role);
    setForm({
      code: role.code || '',
      name: role.name || '',
      description: role.description || '',
      scope: (role.scope as RoleScope) || 'SYSTEM',
      isSystemRole: !!(role.isSystemRole ?? role.isSystem),
    });
    setIsCodeTouched(true);
    setIsFormOpen(true);
  };

  const handleSave = async () => {
    try {
      if (!form.name.trim()) {
        push(t('admin:roles.validation.required'), 'error');
        return;
      }

      setIsSaving(true);
      if (editingRole?.id) {
        await roleApi.update(editingRole.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          scope: form.scope,
          isSystemRole: form.isSystemRole,
        });
      } else {
        await roleApi.create({
          code: form.code.trim() || undefined,
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          scope: form.scope,
          isSystemRole: form.isSystemRole,
        });
      }

      setIsFormOpen(false);
      push(t('common:states.success'), 'success');
      await load();
    } catch (e) {
      push(getErrorMessage(e), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const openPermissionPanel = async (role: AdminRole) => {
    try {
      const detail = await roleApi.get(role.id);
      const ids = (detail.rolePermissions || []).map((entry) => entry.permission.id);
      setPermissionRole(detail);
      setSelectedPermissionIds(ids);
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const handleAssignPermissions = async () => {
    if (!permissionRole) return;

    try {
      if (selectedPermissionIds.length === 0) {
        push(t('admin:roles.validation.permissionsRequired'), 'error');
        return;
      }
      setIsAssigning(true);
      await roleApi.assignPermissions(permissionRole.id, selectedPermissionIds);
      push(t('common:states.success'), 'success');
      setPermissionRole(null);
      await load();
    } catch (e) {
      push(getErrorMessage(e), 'error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteRole) return;
    try {
      await roleApi.remove(deleteRole.id);
      push(t('common:states.success'), 'success');
      setDeleteRole(null);
      await load();
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const permissionGroups = useMemo(() => {
    const map = new Map<string, AdminPermission[]>();
    permissions.forEach((item) => {
      const key = item.code?.split('.')[0] || 'other';
      map.set(key, [...(map.get(key) || []), item]);
    });
    return Array.from(map.entries());
  }, [permissions]);

  const columns: AppTableColumn<AdminRole>[] = [
    { header: t('common:labels.code'), cell: (row) => row.code || '-' },
    { header: t('common:labels.name'), cell: (row) => row.name || '-' },
    { header: t('admin:roles.columns.scope'), cell: (row) => t(`admin:roles.scopes.${row.scope || 'SYSTEM'}`) },
    {
      header: t('admin:roles.columns.systemRole'),
      cell: (row) => ((row.isSystemRole ?? row.isSystem) ? t('admin:roles.system') : t('admin:roles.custom')),
    },
    { header: t('common:labels.created'), cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-') },
    {
      id: 'actions',
      header: t('common:labels.actions'),
      className: 'text-right',
      cell: (row) => (
        <div className='flex justify-end gap-2'>
          <ActionIconButton label={t('common:actions.edit')} icon={<Pencil size={16} />} onClick={() => openEdit(row)} />
          <ActionIconButton label={t('admin:roles.actions.assignPermissions')} icon={<ShieldCheck size={16} />} variant='success' onClick={() => void openPermissionPanel(row)} />
          <ActionIconButton label={t('common:actions.delete')} icon={<Trash2 size={16} />} variant='danger' disabled={!!(row.isSystemRole ?? row.isSystem)} onClick={() => setDeleteRole(row)} />
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title={t('admin:roles.title')} message={error} retry={load} />;

  return (
    <div data-testid='roles-page' className='space-y-4'>
      <AppPageHeader title={t('admin:roles.title')} description={t('admin:roles.description')} actions={<AppButton onClick={openCreate}>{t('admin:roles.actions.create')}</AppButton>} />

      {isFormOpen && (
        <div className='rounded-xl border border-border bg-card p-4 space-y-3'>
          <h3 className='text-lg font-semibold text-foreground'>{editingRole ? t('admin:roles.actions.edit') : t('admin:roles.actions.create')}</h3>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
            <AppInput
              label={t('common:labels.code')}
              value={form.code}
              onChange={(e) => {
                setIsCodeTouched(true);
                setForm((p) => ({ ...p, code: toRoleCode(e.target.value) }));
              }}
              disabled={!!editingRole}
              placeholder={t('admin:roles.fields.autoCodePlaceholder')}
            />
            <AppInput
              label={t('common:labels.name')}
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm((p) => ({
                  ...p,
                  name: nextName,
                  code: !editingRole && !isCodeTouched ? toRoleCode(nextName) : p.code,
                }));
              }}
              required
            />
            <AppSelect label={t('admin:roles.columns.scope')} options={scopeOptions(t)} value={form.scope} onValueChange={(v) => setForm((p) => ({ ...p, scope: v as RoleScope }))} />
            <AppInput label={t('admin:roles.fields.description')} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <label className='inline-flex items-center gap-2 text-sm text-foreground'>
            <input type='checkbox' checked={form.isSystemRole} onChange={(e) => setForm((p) => ({ ...p, isSystemRole: e.target.checked }))} />
            <span>{t('admin:roles.fields.isSystemRole')}</span>
          </label>
          <div className='flex justify-end gap-2'>
            <AppButton variant='outline' onClick={() => setIsFormOpen(false)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={isSaving} onClick={() => void handleSave()}>{t('common:actions.save')}</AppButton>
          </div>
        </div>
      )}

      {permissionRole && (
        <div className='rounded-xl border border-border bg-card p-4 space-y-3'>
          <h3 className='text-lg font-semibold text-foreground'>
            {t('admin:roles.actions.assignPermissions')} - {permissionRole.name}
          </h3>
          <div className='max-h-80 overflow-auto rounded-lg border border-border p-3 space-y-3'>
            {permissionGroups.map(([group, items]) => (
              <div key={group} className='space-y-2'>
                <p className='text-xs uppercase tracking-wide text-muted-foreground'>{formatPermissionGroupLabel(group, t)}</p>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-2'>
                  {items.map((perm) => {
                    const checked = selectedPermissionIds.includes(perm.id);
                    return (
                      <label key={perm.id} className='inline-flex items-center gap-2 text-sm text-foreground'>
                        <input
                          type='checkbox'
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...selectedPermissionIds, perm.id]
                              : selectedPermissionIds.filter((id) => id !== perm.id);
                            setSelectedPermissionIds(next);
                          }}
                        />
                        <span>{perm.code}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className='flex justify-end gap-2'>
            <AppButton variant='outline' onClick={() => setPermissionRole(null)}>{t('common:actions.cancel')}</AppButton>
            <AppButton loading={isAssigning} onClick={() => void handleAssignPermissions()}>{t('common:actions.save')}</AppButton>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState title={t('admin:roles.empty')} />
      ) : (
        <div className='glass-card overflow-x-auto rounded-2xl'>
          <AppTable<AdminRole> tableTestId='roles-table' columns={columns} data={rows} rowKey={(row) => row.id} />
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteRole}
        onClose={() => setDeleteRole(null)}
        onConfirm={async () => void handleDelete()}
        title={t('admin:roles.deleteTitle')}
        description={t('admin:roles.deleteConfirm')}
        cancelText={t('common:actions.cancel')}
        confirmText={t('common:actions.confirm')}
      />
    </div>
  );
};

export default RolesPage;
