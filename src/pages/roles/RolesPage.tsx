import React, { useEffect, useState } from 'react';
import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';
import { AppCard, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useTranslation } from 'react-i18next';

interface RoleRow {
  id: string;
  code: string;
  name: string;
  scope?: string;
  isSystemRole?: boolean;
  createdAt?: string;
}

const RolesPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(API_ENDPOINTS.identity.roles);
      const payload = unwrapResponse<any>(res.data);
      setRows(Array.isArray(payload) ? payload : payload?.items || []);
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

  const columns: AppTableColumn<RoleRow>[] = [
    { header: t('common:labels.code'), cell: (row) => row.code || '-' },
    { header: t('common:labels.name'), cell: (row) => row.name || '-' },
    { header: 'Scope', cell: (row) => row.scope || '-' },
    { header: 'He thong', cell: (row) => (row.isSystemRole ? 'System' : 'Custom') },
    { header: 'Ngay tao', cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-') },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title={t('admin:roles.title')} message={error} retry={load} />;

  return (
    <div data-testid="roles-page" className="space-y-4">
      <h1 className="text-2xl font-bold">{t('admin:roles.title')}</h1>
      {rows.length === 0 ? (
        <EmptyState title={t('admin:roles.empty')} />
      ) : (
        <AppCard noPadding>
          <AppTable<RoleRow> tableTestId="roles-table" columns={columns} data={rows} rowKey={(row) => row.id} />
        </AppCard>
      )}
    </div>
  );
};

export default RolesPage;
