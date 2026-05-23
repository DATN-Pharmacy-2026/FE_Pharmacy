import React, { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationTemplateApi } from '@services/notification/notification.api';
import {
  ActionIconButton,
  AppButton,
  AppInput,
  AppPageHeader,
  AppPagination,
  AppTable,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';

const INITIAL_FORM = {
  code: '',
  eventType: 'SYSTEM',
  channel: 'IN_APP',
  locale: 'vi',
  titleTemplate: '',
  messageTemplate: '',
  enabled: true,
  isDefault: false,
  variables: '{}',
};

const NotificationTemplatesPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<any>(INITIAL_FORM);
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
      setError(t('admin:notifications.templates.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const save = async () => {
    const payload = { ...form, variables: form.variables ? JSON.parse(form.variables) : undefined };
    if (editing?.id) await notificationTemplateApi.update(editing.id, payload);
    else await notificationTemplateApi.create(payload);
    setEditing(null);
    setForm(INITIAL_FORM);
    await load();
  };

  const renderPreview = async () => {
    try {
      const payload = {
        code: form.code || undefined,
        eventType: form.eventType,
        channel: form.channel,
        locale: form.locale,
        titleTemplate: form.titleTemplate,
        messageTemplate: form.messageTemplate,
        htmlTemplate: form.htmlTemplate,
        context: form.variables ? JSON.parse(form.variables) : {},
      };
      const res = await notificationTemplateApi.render(payload);
      setPreview(JSON.stringify(res, null, 2));
    } catch {
      setPreview(t('admin:notifications.templates.previewError'));
    }
  };

  const cols: AppTableColumn<any>[] = [
    { header: t('admin:notifications.templates.table.code'), cell: (r) => r.code || '-' },
    { header: t('admin:notifications.templates.table.event'), cell: (r) => r.eventType || '-' },
    { header: t('admin:notifications.templates.table.channel'), cell: (r) => r.channel || '-' },
    { header: t('admin:notifications.templates.table.locale'), cell: (r) => r.locale || '-' },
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
              setForm({ ...r, variables: JSON.stringify(r.variables || {}, null, 2) });
            }}
          />
          <ActionIconButton
            label={t('actions.delete')}
            icon={<Trash2 size={16} />}
            variant='danger'
            onClick={() => void notificationTemplateApi.remove(r.id).then(load)}
          />
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:notifications.templates.title')} message={error} retry={load} />;

  return (
    <div data-testid='admin-notification-templates-page' className='space-y-4'>
      <AppPageHeader
        title={t('admin:notifications.templates.title')}
        description={t('admin:notifications.templates.description')}
        actions={
          <div className='flex gap-2'>
            <AppButton data-testid='notification-template-seed-defaults-button' variant='outline' onClick={() => void notificationTemplateApi.seedDefaults().then(load)}>
              {t('admin:notifications.templates.seedDefaults')}
            </AppButton>
            <AppButton onClick={() => setEditing({})}>{t('actions.create')}</AppButton>
          </div>
        }
      />

      <div data-testid='notification-template-form' className='rounded border p-3 grid grid-cols-1 md:grid-cols-2 gap-3'>
        <AppInput placeholder={t('admin:notifications.templates.form.code')} value={form.code || ''} onChange={(e) => setForm((p: any) => ({ ...p, code: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.eventType')} value={form.eventType || ''} onChange={(e) => setForm((p: any) => ({ ...p, eventType: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.channel')} value={form.channel || ''} onChange={(e) => setForm((p: any) => ({ ...p, channel: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.locale')} value={form.locale || ''} onChange={(e) => setForm((p: any) => ({ ...p, locale: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.subject')} value={form.subject || ''} onChange={(e) => setForm((p: any) => ({ ...p, subject: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.titleTemplate')} value={form.titleTemplate || ''} onChange={(e) => setForm((p: any) => ({ ...p, titleTemplate: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.messageTemplate')} value={form.messageTemplate || ''} onChange={(e) => setForm((p: any) => ({ ...p, messageTemplate: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.htmlTemplate')} value={form.htmlTemplate || ''} onChange={(e) => setForm((p: any) => ({ ...p, htmlTemplate: e.target.value }))} />
        <AppInput placeholder={t('admin:notifications.templates.form.variables')} value={form.variables || ''} onChange={(e) => setForm((p: any) => ({ ...p, variables: e.target.value }))} />
        <AppButton onClick={() => void save()}>{t('actions.save')}</AppButton>
      </div>

      <AppButton data-testid='notification-template-render-preview-button' variant='outline' onClick={() => void renderPreview()}>
        {t('admin:notifications.templates.renderPreview')}
      </AppButton>
      <pre data-testid='notification-template-preview' className='rounded border p-3 text-xs whitespace-pre-wrap'>
        {preview || t('admin:notifications.templates.noPreview')}
      </pre>

      {rows.length === 0 ? (
        <EmptyState title={t('admin:notifications.templates.empty')} />
      ) : (
        <>
          <AppTable<any> tableTestId='notification-template-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} total={total} limit={20} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default NotificationTemplatesPage;
