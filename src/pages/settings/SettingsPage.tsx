import React, { useEffect, useState } from 'react';
import { settingApi } from '@services/settings/settings.api';
import { AppButton, AppInput, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { usePermission } from '@hooks/usePermission';

const isSensitive = (key: string) => ['secret', 'token', 'password', 'smtp', 'database', 'jwt'].some((k) => key.toLowerCase().includes(k));

const SettingsPage: React.FC = () => {
  const { hasPermission } = usePermission();
  const canManage = hasPermission('settings.manage');
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState('');
  const [editingValue, setEditingValue] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await settingApi.list({ page, limit: 20 });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError('Không t?i du?c cài d?t.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page]);

  const save = async () => {
    await settingApi.update(editingId, { value: editingValue });
    setEditingId('');
    setEditingValue('');
    await load();
  };

  const cols: AppTableColumn<any>[] = [
    { header: 'Khóa', cell: (r) => r.key || '-' },
    {
      header: 'Giá tr?',
      cell: (r) => {
        if (isSensitive(r.key || '')) return <span data-testid='setting-sensitive-value'>••••••</span>;
        if (editingId === r.id) return <AppInput value={editingValue} onChange={(e) => setEditingValue(e.target.value)} />;
        return String(r.value ?? '-');
      },
    },
    { header: 'Ph?m vi', cell: (r) => r.scope || '-' },
    { header: 'Ngày c?p nh?t', cell: (r) => r.updatedAt ? new Date(r.updatedAt).toLocaleString('vi-VN') : '-' },
    { id: 'actions', header: 'Thao tác', className: 'text-right', cell: (r) => canManage ? (editingId === r.id ? <AppButton data-testid='setting-save-button' onClick={() => void save()}>Luu</AppButton> : <AppButton variant='outline' onClick={() => { setEditingId(r.id); setEditingValue(String(r.value ?? '')); }}>S?a</AppButton>) : '-' },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='Cài d?t' message={error} retry={load} />;

  return (
    <div data-testid='admin-settings-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Cài d?t</h1>
      {rows.length === 0 ? <EmptyState title='Không có d? li?u' /> : <><AppTable<any> tableTestId='settings-table' columns={cols} data={rows} rowKey={(r) => r.id} /><AppPagination page={page} totalItems={total} pageSize={20} totalPages={totalPages} onPageChange={setPage} /></>}
    </div>
  );
};

export default SettingsPage;

