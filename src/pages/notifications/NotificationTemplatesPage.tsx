import React, { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { notificationTemplateApi } from '@services/notification/notification.api';
import { ActionIconButton, AppButton, AppInput, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

const NotificationTemplatesPage: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<any>({ code: '', eventType: 'SYSTEM', channel: 'IN_APP', locale: 'vi', titleTemplate: '', messageTemplate: '', enabled: true, isDefault: false, variables: '{}' });
  const [editing, setEditing] = useState<any | null>(null);
  const [preview, setPreview] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationTemplateApi.list({ page, limit: 20 });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError('Không t?i du?c m?u thông báo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page]);

  const save = async () => {
    const payload = { ...form, variables: form.variables ? JSON.parse(form.variables) : undefined };
    if (editing?.id) await notificationTemplateApi.update(editing.id, payload);
    else await notificationTemplateApi.create(payload);
    setEditing(null);
    await load();
  };

  const renderPreview = async () => {
    try {
      const payload = { code: form.code || undefined, eventType: form.eventType, channel: form.channel, locale: form.locale, titleTemplate: form.titleTemplate, messageTemplate: form.messageTemplate, htmlTemplate: form.htmlTemplate, context: form.variables ? JSON.parse(form.variables) : {} };
      const res = await notificationTemplateApi.render(payload);
      setPreview(JSON.stringify(res, null, 2));
    } catch {
      setPreview('Render preview không kh? d?ng ho?c thi?u bi?n.');
    }
  };

  const cols: AppTableColumn<any>[] = [
    { header: 'Code', cell: (r) => r.code || '-' },
    { header: 'Event', cell: (r) => r.eventType || '-' },
    { header: 'Channel', cell: (r) => r.channel || '-' },
    { header: 'Locale', cell: (r) => r.locale || '-' },
    { id: 'actions', header: 'Thao tác', className: 'text-right', cell: (r) => <div className='flex justify-end gap-2'><ActionIconButton label='S?a' icon={<Pencil size={16} />} onClick={() => { setEditing(r); setForm({ ...r, variables: JSON.stringify(r.variables || {}, null, 2) }); }} /><ActionIconButton label='Xóa' icon={<Trash2 size={16} />} variant='danger' onClick={() => void notificationTemplateApi.remove(r.id).then(load)} /></div> },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='M?u thông báo' message={error} retry={load} />;

  return (
    <div data-testid='admin-notification-templates-page' className='space-y-4'>
      <div className='flex items-center justify-between'><h1 className='text-2xl font-bold'>M?u thông báo</h1><div className='flex gap-2'><AppButton data-testid='notification-template-seed-defaults-button' variant='outline' onClick={() => void notificationTemplateApi.seedDefaults().then(load)}>Seed m?c d?nh</AppButton><AppButton onClick={() => { setEditing({}); }}>T?o m?i</AppButton></div></div>
      <div data-testid='notification-template-form' className='rounded border p-3 grid grid-cols-1 md:grid-cols-2 gap-3'>
        <AppInput placeholder='code' value={form.code || ''} onChange={(e) => setForm((p: any) => ({ ...p, code: e.target.value }))} />
        <AppInput placeholder='eventType' value={form.eventType || ''} onChange={(e) => setForm((p: any) => ({ ...p, eventType: e.target.value }))} />
        <AppInput placeholder='channel' value={form.channel || ''} onChange={(e) => setForm((p: any) => ({ ...p, channel: e.target.value }))} />
        <AppInput placeholder='locale' value={form.locale || ''} onChange={(e) => setForm((p: any) => ({ ...p, locale: e.target.value }))} />
        <AppInput placeholder='subject' value={form.subject || ''} onChange={(e) => setForm((p: any) => ({ ...p, subject: e.target.value }))} />
        <AppInput placeholder='titleTemplate' value={form.titleTemplate || ''} onChange={(e) => setForm((p: any) => ({ ...p, titleTemplate: e.target.value }))} />
        <AppInput placeholder='messageTemplate' value={form.messageTemplate || ''} onChange={(e) => setForm((p: any) => ({ ...p, messageTemplate: e.target.value }))} />
        <AppInput placeholder='htmlTemplate' value={form.htmlTemplate || ''} onChange={(e) => setForm((p: any) => ({ ...p, htmlTemplate: e.target.value }))} />
        <AppInput placeholder='variables JSON' value={form.variables || ''} onChange={(e) => setForm((p: any) => ({ ...p, variables: e.target.value }))} />
        <AppButton onClick={() => void save()}>Luu</AppButton>
      </div>
      <AppButton data-testid='notification-template-render-preview-button' variant='outline' onClick={() => void renderPreview()}>Render preview</AppButton>
      <pre data-testid='notification-template-preview' className='rounded border p-3 text-xs whitespace-pre-wrap'>{preview || 'Chua có preview'}</pre>
      {rows.length === 0 ? <EmptyState title='Không có d? li?u' /> : <><AppTable<any> tableTestId='notification-template-table' columns={cols} data={rows} rowKey={(r) => r.id} /><AppPagination page={page} totalItems={total} pageSize={20} totalPages={totalPages} onPageChange={setPage} /></>}
    </div>
  );
};

export default NotificationTemplatesPage;

