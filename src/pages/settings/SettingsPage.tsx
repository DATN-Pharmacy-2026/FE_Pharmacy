import React, { useEffect, useState } from 'react';
import { Pencil, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { settingApi } from '@services/settings/settings.api';
import { ActionIconButton, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useToast } from '@stores/toast.store';

const isSensitive = (key: string) => ['secret', 'token', 'password', 'smtp', 'database', 'jwt', 'vnpay', 'momo', 'zalopay'].some((k) => key.toLowerCase().includes(k));

const SettingsPage: React.FC = () => {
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
      const res = await settingApi.list({ page, limit: 20 });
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

  useEffect(() => {
    void load();
  }, [page]);

  const cols: AppTableColumn<any>[] = [
    { header: t('labels.key'), cell: (r) => r.key },
    { header: t('labels.value'), cell: (r) => isSensitive(r.key || '') ? <span data-testid="setting-sensitive-mask">••••••</span> : String(r.value ?? '-') },
    { header: t('labels.updated'), cell: (r) => r.updatedAt ? new Date(r.updatedAt).toLocaleString('vi-VN') : '-' },
    { id: 'actions', header: t('labels.actions'), className: 'text-right', cell: () => <div className="flex justify-end gap-2"><ActionIconButton data-testid="row-action-edit" label={t('actions.edit')} icon={<Pencil size={16} />} onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')} /><ActionIconButton data-testid="row-action-process" label={t('actions.save')} icon={<Save size={16} />} variant="success" onClick={() => toast.push('Chức năng chưa hỗ trợ trong demo.', 'info')} /></div> },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('pages.settings')} message={error} retry={load} />;

  return (
    <div data-testid="settings-page" className="space-y-4">
      <h1 className="text-2xl font-bold">{t('pages.settings')}</h1>
      {rows.length === 0 ? <EmptyState title={t('states.empty')} /> : (
        <>
          <AppTable<any> tableTestId="settings-table" columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalItems={total} pageSize={20} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default SettingsPage;
