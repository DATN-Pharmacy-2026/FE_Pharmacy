import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationPreferenceApi } from '@services/notification/notification.api';
import {
  ActionIconButton,
  AppButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppSelect,
  AppTable,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';

const isHHmm = (v: string) => !v || /^([01]\d|2[0-3]):([0-5]\d)$/.test(v);

const INITIAL_FORM = {
  eventType: 'SYSTEM',
  channel: 'IN_APP',
  enabled: true,
  quietHoursStart: '',
  quietHoursEnd: '',
  timezone: 'Asia/Ho_Chi_Minh',
};

const NotificationPreferencesPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const { branches, warehouses } = useBranchContext();
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<any>(INITIAL_FORM);

  const branchOptions = useMemo(
    () => [{ label: t('admin:notifications.preferences.form.noneOption'), value: '__NONE__' }, ...branches.map((b) => ({ label: b.name || b.code || b.id, value: b.id }))],
    [branches, t],
  );
  const warehouseOptions = useMemo(
    () => [{ label: t('admin:notifications.preferences.form.noneOption'), value: '__NONE__' }, ...warehouses.map((w) => ({ label: w.name || w.code || w.id, value: w.id }))],
    [warehouses, t],
  );

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationPreferenceApi.list({ page, limit: 20 });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError(t('admin:notifications.preferences.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const save = async () => {
    if (!isHHmm(form.quietHoursStart) || !isHHmm(form.quietHoursEnd)) {
      setError(t('admin:notifications.preferences.invalidQuietHours'));
      return;
    }

    const payload = {
      ...form,
      branchId: form.branchId === '__NONE__' ? undefined : form.branchId,
      warehouseId: form.warehouseId === '__NONE__' ? undefined : form.warehouseId,
    };

    if (editing?.id) await notificationPreferenceApi.update(editing.id, payload);
    else await notificationPreferenceApi.create(payload);

    setEditing(null);
    setForm(INITIAL_FORM);
    await load();
  };

  const cols: AppTableColumn<any>[] = [
    { header: t('admin:notifications.preferences.table.event'), cell: (r) => r.eventType || '-' },
    { header: t('admin:notifications.preferences.table.channel'), cell: (r) => r.channel || '-' },
    { header: t('admin:notifications.preferences.table.enabled'), cell: (r) => String(!!r.enabled) },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (r) => (
        <div className='flex justify-end gap-2'>
          <ActionIconButton
            label={t('actions.edit')}
            icon={<Pencil size={16} />}
            onClick={() => {
              setEditing(r);
              setForm(r);
            }}
          />
          <ActionIconButton
            label={t('actions.delete')}
            icon={<Trash2 size={16} />}
            variant='danger'
            onClick={() => void notificationPreferenceApi.remove(r.id).then(load)}
          />
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:notifications.preferences.title')} message={error} retry={load} />;

  return (
    <div data-testid='admin-notification-preferences-page' className='space-y-4'>
      <AppPageHeader
        title={t('admin:notifications.preferences.title')}
        description={t('admin:notifications.preferences.description')}
        actions={
          <AppButton
            data-testid='notification-preference-create-button'
            onClick={() => {
              setEditing({});
              setForm(INITIAL_FORM);
            }}
          >
            {t('actions.create')}
          </AppButton>
        }
      />

      <div data-testid='notification-preference-form' className='rounded border p-3 grid grid-cols-1 md:grid-cols-3 gap-3'>
        <AppInput placeholder={t('admin:notifications.preferences.form.userId')} value={form.userId || ''} onChange={(e) => setForm((p: any) => ({ ...p, userId: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.preferences.form.eventType')} value={form.eventType || ''} onChange={(e) => setForm((p: any) => ({ ...p, eventType: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.preferences.form.channel')} value={form.channel || ''} onChange={(e) => setForm((p: any) => ({ ...p, channel: e.target.value }))} />
        <AppSelect options={branchOptions} value={form.branchId || '__NONE__'} onValueChange={(v) => setForm((p: any) => ({ ...p, branchId: v }))} />
        <AppSelect options={warehouseOptions} value={form.warehouseId || '__NONE__'} onValueChange={(v) => setForm((p: any) => ({ ...p, warehouseId: v }))} />
        <AppInput placeholder={t('admin:notifications.preferences.form.severityThreshold')} value={form.severityThreshold || ''} onChange={(e) => setForm((p: any) => ({ ...p, severityThreshold: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.preferences.form.quietHoursStart')} value={form.quietHoursStart || ''} onChange={(e) => setForm((p: any) => ({ ...p, quietHoursStart: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.preferences.form.quietHoursEnd')} value={form.quietHoursEnd || ''} onChange={(e) => setForm((p: any) => ({ ...p, quietHoursEnd: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.preferences.form.timezone')} value={form.timezone || ''} onChange={(e) => setForm((p: any) => ({ ...p, timezone: e.target.value }))} />
        <AppButton onClick={() => void save()}>{t('actions.save')}</AppButton>
        <AppButton data-testid='notification-preference-resolve-button' variant='outline' onClick={() => void notificationPreferenceApi.resolve(form)}>
          {t('admin:notifications.preferences.resolve')}
        </AppButton>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t('admin:notifications.preferences.empty')} />
      ) : (
        <>
          <AppTable<any> tableTestId='notification-preference-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} total={total} limit={20} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default NotificationPreferencesPage;
