import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';
import { AppCard, AppPageHeader, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

interface PermissionRow {
  id: string;
  code: string;
  name: string;
  module?: string;
  action?: string;
  createdAt?: string;
}

const PermissionsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [rows, setRows] = useState<PermissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(API_ENDPOINTS.identity.permissions);
      const payload = unwrapResponse<any>(res.data);
      setRows(Array.isArray(payload) ? payload : payload?.items || []);
      setError(null);
    } catch {
      setError(t('admin:permissions.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const columns: AppTableColumn<PermissionRow>[] = [
    { header: t('common:labels.code'), cell: (row) => row.code || '-' },
    { header: t('common:labels.name'), cell: (row) => row.name || '-' },
    { header: t('admin:permissions.columns.module'), cell: (row) => row.module || '-' },
    { header: t('admin:permissions.columns.action'), cell: (row) => row.action || '-' },
    { header: t('common:labels.created'), cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-') },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title={t('admin:permissions.title')} message={error} retry={load} />;

  return (
    <div data-testid="permissions-page" className="space-y-4">
      <AppPageHeader title={t('admin:permissions.title')} />
      {rows.length === 0 ? (
        <EmptyState title={t('admin:permissions.empty')} />
      ) : (
        <AppCard noPadding>
          <AppTable<PermissionRow> tableTestId="permissions-table" columns={columns} data={rows} rowKey={(row) => row.id} />
        </AppCard>
      )}
    </div>
  );
};

export default PermissionsPage;
