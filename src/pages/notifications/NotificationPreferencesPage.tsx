import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { notificationPreferenceApi } from '@services/notification/notification.api';
import { ActionIconButton, AppButton, AppFilterPanel, AppInput, AppPagination, AppSelect, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';

const isHHmm = (v: string) => !v || /^([01]\d|2[0-3]):([0-5]\d)$/.test(v);

const NotificationPreferencesPage: React.FC = () => {
  const { branches, warehouses } = useBranchContext();
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<any>({ eventType: 'SYSTEM', channel: 'IN_APP', enabled: true, quietHoursStart: '', quietHoursEnd: '', timezone: 'Asia/Ho_Chi_Minh' });

  const branchOptions = useMemo(() => [{ label: 'Không ch?n', value: '__NONE__' }, ...branches.map((b) => ({ label: b.name || b.code || b.id, value: b.id }))], [branches]);
  const warehouseOptions = useMemo(() => [{ label: 'Không ch?n', value: '__NONE__' }, ...warehouses.map((w) => ({ label: w.name || w.code || w.id, value: w.id }))], [warehouses]);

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
      setError('Không t?i du?c c?u hình thông báo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page]);

  const save = async () => {
    if (!isHHmm(form.quietHoursStart) || !isHHmm(form.quietHoursEnd)) {
      setError('Gi? yên l?ng ph?i theo d?nh d?ng HH:mm.');
      return;
    }
    const payload = { ...form, branchId: form.branchId === '__NONE__' ? undefined : form.branchId, warehouseId: form.warehouseId === '__NONE__' ? undefined : form.warehouseId };
    if (editing?.id) await notificationPreferenceApi.update(editing.id, payload);
    else await notificationPreferenceApi.create(payload);
    setEditing(null);
    setForm({ eventType: 'SYSTEM', channel: 'IN_APP', enabled: true, quietHoursStart: '', quietHoursEnd: '', timezone: 'Asia/Ho_Chi_Minh' });
    await load();
  };

  const cols: AppTableColumn<any>[] = [
    { header: 'S? ki?n', cell: (r) => r.eventType || '-' },
    { header: 'Kênh', cell: (r) => r.channel || '-' },
    { header: 'B?t', cell: (r) => String(!!r.enabled) },
    {
      id: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      cell: (r) => <div className='flex justify-end gap-2'><ActionIconButton label='S?a' icon={<Pencil size={16} />} onClick={() => { setEditing(r); setForm(r); }} /><ActionIconButton label='Xóa' icon={<Trash2 size={16} />} variant='danger' onClick={() => void notificationPreferenceApi.remove(r.id).then(load)} /></div>,
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='C?u hình thông báo' message={error} retry={load} />;

  return (
    <div data-testid='admin-notification-preferences-page' className='space-y-4'>
      <div className='flex items-center justify-between'><h1 className='text-2xl font-bold'>C?u hình thông báo</h1><AppButton data-testid='notification-preference-create-button' onClick={() => { setEditing({}); setForm({ eventType: 'SYSTEM', channel: 'IN_APP', enabled: true }); }}>T?o m?i</AppButton></div>
      <div data-testid='notification-preference-form' className='rounded border p-3 grid grid-cols-1 md:grid-cols-3 gap-3'>
        <AppInput placeholder='userId (tùy ch?n)' value={form.userId || ''} onChange={(e) => setForm((p: any) => ({ ...p, userId: e.target.value }))} />
        <AppInput placeholder='eventType' value={form.eventType || ''} onChange={(e) => setForm((p: any) => ({ ...p, eventType: e.target.value }))} />
        <AppInput placeholder='channel' value={form.channel || ''} onChange={(e) => setForm((p: any) => ({ ...p, channel: e.target.value }))} />
        <AppSelect options={branchOptions} value={form.branchId || '__NONE__'} onValueChange={(v) => setForm((p: any) => ({ ...p, branchId: v }))} />
        <AppSelect options={warehouseOptions} value={form.warehouseId || '__NONE__'} onValueChange={(v) => setForm((p: any) => ({ ...p, warehouseId: v }))} />
        <AppInput placeholder='severityThreshold' value={form.severityThreshold || ''} onChange={(e) => setForm((p: any) => ({ ...p, severityThreshold: e.target.value }))} />
        <AppInput placeholder='quietHoursStart HH:mm' value={form.quietHoursStart || ''} onChange={(e) => setForm((p: any) => ({ ...p, quietHoursStart: e.target.value }))} />
        <AppInput placeholder='quietHoursEnd HH:mm' value={form.quietHoursEnd || ''} onChange={(e) => setForm((p: any) => ({ ...p, quietHoursEnd: e.target.value }))} />
        <AppInput placeholder='timezone' value={form.timezone || ''} onChange={(e) => setForm((p: any) => ({ ...p, timezone: e.target.value }))} />
        <AppButton onClick={() => void save()}>Luu</AppButton>
        <AppButton data-testid='notification-preference-resolve-button' variant='outline' onClick={() => void notificationPreferenceApi.resolve(form)}>Resolve</AppButton>
      </div>
      {rows.length === 0 ? <EmptyState title='Không có d? li?u' /> : <><AppTable<any> tableTestId='notification-preference-table' columns={cols} data={rows} rowKey={(r) => r.id} /><AppPagination page={page} totalItems={total} pageSize={20} totalPages={totalPages} onPageChange={setPage} /></>}
    </div>
  );
};

export default NotificationPreferencesPage;

