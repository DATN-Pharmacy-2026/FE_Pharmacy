import React, { useEffect, useState } from 'react';
import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';
import { AppCard, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

interface PermissionRow {
  id: string;
  code: string;
  name: string;
  module?: string;
  action?: string;
  createdAt?: string;
}

const PermissionsPage: React.FC = () => {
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
      setError('Khong tai duoc danh sach quyen.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const columns: AppTableColumn<PermissionRow>[] = [
    { header: 'Ma quyen', cell: (row) => row.code || '-' },
    { header: 'Ten quyen', cell: (row) => row.name || '-' },
    { header: 'Module', cell: (row) => row.module || '-' },
    { header: 'Action', cell: (row) => row.action || '-' },
    { header: 'Ngay tao', cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-') },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title="Quyen" message={error} retry={load} />;

  return (
    <div data-testid="permissions-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Quyen</h1>
      {rows.length === 0 ? (
        <EmptyState title="Chua co quyen" />
      ) : (
        <AppCard noPadding>
          <AppTable<PermissionRow> tableTestId="permissions-table" columns={columns} data={rows} rowKey={(row) => row.id} />
        </AppCard>
      )}
    </div>
  );
};

export default PermissionsPage;

