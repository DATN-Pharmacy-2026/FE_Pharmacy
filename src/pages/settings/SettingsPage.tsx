import React, { useEffect, useMemo, useState } from 'react';
import { EyeOff, Lock, Pencil, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { settingApi } from '@services/settings/settings.api';
import {
  AppBadge,
  AppCard,
  AppIconButton,
  AppPageHeader,
  AppPagination,
  RowActions,
  AppTable,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import { useToast } from '@stores/toast.store';
import { usePermission } from '@hooks/usePermission';
import { PERMISSIONS } from '@constants/permissions';

const isSensitive = (key: string) =>
  ['secret', 'token', 'password', 'smtp', 'database', 'jwt', 'vnpay', 'momo', 'zalopay'].some((k) =>
    key.toLowerCase().includes(k),
  );

type SettingRow = {
  id: string;
  key: string;
  value?: string | number | boolean | null;
  updatedAt?: string;
};

const SettingsPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const toast = useToast();
  const { hasPermission } = usePermission();
  const canManageSettings = hasPermission(PERMISSIONS.SETTINGS_MANAGE);

  const [rows, setRows] = useState<SettingRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await settingApi.list({ page, limit: 20 });
      setRows(res.items as SettingRow[]);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('states.unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const stats = useMemo(() => {
    const sensitiveCount = rows.filter((r) => isSensitive(r.key || '')).length;
    return {
      total: rows.length,
      sensitive: sensitiveCount,
      editable: canManageSettings ? rows.length : 0,
    };
  }, [rows, canManageSettings]);

  const cols: AppTableColumn<SettingRow>[] = [
    { header: t('labels.key'), cell: (r) => r.key },
    {
      header: t('labels.value'),
      cell: (r) =>
        isSensitive(r.key || '') ? (
          <span data-testid='setting-sensitive-mask' className='inline-flex items-center gap-2 text-muted-foreground'>
            <EyeOff size={14} />
            ••••••
          </span>
        ) : (
          String(r.value ?? '-')
        ),
    },
    { header: t('labels.updated'), cell: (r) => (r.updatedAt ? new Date(r.updatedAt).toLocaleString('vi-VN') : '-') },
    {
      id: 'scope',
      header: 'Quyen',
      cell: (r) =>
        isSensitive(r.key || '') ? (
          <AppBadge className='bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'>Sensitive</AppBadge>
        ) : (
          <AppBadge className='bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'>Standard</AppBadge>
        ),
    },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (r) => (
        <RowActions>
          <AppIconButton
            data-testid='row-action-edit'
            variant='edit'
            icon={<Pencil size={16} />}
            onClick={() => toast.push('Chuc nang chua ho tro trong demo.', 'info')}
            disabled={!canManageSettings}
            title={!canManageSettings ? t('admin:common.states.noPermission') : t('common:actions.edit')}
            aria-label='Edit'
          />
          <AppIconButton
            data-testid='row-action-process'
            variant='success'
            icon={<Save size={16} />}
            onClick={() => toast.push('Chuc nang chua ho tro trong demo.', 'info')}
            disabled={!canManageSettings || isSensitive(r.key || '')}
            title={!canManageSettings ? t('admin:common.states.noPermission') : isSensitive(r.key || '') ? t('admin:settings.sensitiveLocked') : t('common:actions.save')}
            aria-label='Save'
          />
        </RowActions>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('pages.settings')} message={error} retry={load} />;

  return (
    <div data-testid='settings-page' className='space-y-4'>
      <AppPageHeader title={t('admin:settings.title')} description={t('admin:settings.description')} />

      {!canManageSettings && (
        <AppCard className='p-4 border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400'>
          <div className='flex items-center gap-2'>
            <Lock size={16} />
            <p data-testid='settings-readonly-notice' className='text-sm'>
              Ban chi co quyen xem. Cac field nhay cam duoc an va tat ca hanh dong sua/luu bi vo hieu hoa.
            </p>
          </div>
        </AppCard>
      )}

      <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
        <AppCard className='p-4'>
          <p className='text-sm text-muted-foreground'>Tong settings</p>
          <p className='text-2xl font-bold text-foreground'>{stats.total}</p>
        </AppCard>
        <AppCard className='p-4'>
          <p className='text-sm text-muted-foreground'>Sensitive fields</p>
          <p className='text-2xl font-bold text-amber-600 dark:text-amber-400'>{stats.sensitive}</p>
        </AppCard>
        <AppCard className='p-4'>
          <p className='text-sm text-muted-foreground'>Editable</p>
          <p className='text-2xl font-bold text-primary'>{stats.editable}</p>
        </AppCard>
      </div>

      <AppCard noPadding>
        {rows.length === 0 ? (
          <EmptyState title={t('states.empty')} />
        ) : (
          <>
            <AppTable<SettingRow> tableTestId='settings-table' columns={cols} data={rows} rowKey={(r) => r.id} />
            <AppPagination page={page} total={total} limit={20} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </AppCard>
    </div>
  );
};

export default SettingsPage;
