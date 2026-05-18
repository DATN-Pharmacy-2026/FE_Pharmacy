import React, { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationTemplateApi } from '@services/notification/notification.api';
import { ActionIconButton, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useToast } from '@stores/toast.store';

const NotificationTemplatesPage: React.FC = () => {
  const { t } = useTranslation('common');
  const toast = useToast();
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationTemplateApi.list({ page, limit: 20 });
      setRows(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('states.unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const cols: AppTableColumn<any>[] = [
    { header: 'Code', cell: (r) => r.code || '-' },
    { header: 'Event', cell: (r) => r.eventType || '-' },
    { header: 'Channel', cell: (r) => r.channel || '-' },
    { header: 'Locale', cell: (r) => r.locale || '-' },
    { header: 'Enabled', cell: (r) => String(!!r.enabled) },
    { id: 'actions', header: t('labels.actions'), className: 'text-right', cell: () => <div className='flex justify-end gap-2'><ActionIconButton data-testid='row-action-edit' label={t('actions.edit')} icon={<Pencil size={16} />} onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')} /><ActionIconButton data-testid='row-action-delete' label={t('actions.delete')} icon={<Trash2 size={16} />} variant='danger' onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')} /></div> },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='Notification Templates' message={error} retry={load} />;

  return (
    <div data-testid='notification-templates-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Notification Templates</h1>
        <div className='flex gap-2'>
          <button data-testid='notification-template-create-button' className='rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium shadow-sm cursor-pointer' onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')}>{t('actions.create')}</button>
          <button data-testid='notification-template-seed-defaults-button' className='rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium shadow-sm cursor-pointer' onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')}>Seed defaults</button>
        </div>
      </div>
      <button data-testid='notification-template-render-button' className='rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium shadow-sm cursor-pointer' onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')}>Render preview</button>
      <div data-testid='notification-template-preview' className='text-sm text-muted-foreground'>Preview se duoc render an toan tu backend neu co endpoint.</div>
      {rows.length === 0 ? <EmptyState title={t('states.empty')} /> : (
        <>
          <AppTable<any> tableTestId='notification-template-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalItems={total} pageSize={20} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default NotificationTemplatesPage;
