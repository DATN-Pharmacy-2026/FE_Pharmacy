import React, { useEffect, useState } from 'react';
import { AppCard, AppPageHeader, AppTable, EmptyState, ErrorState, LoadingState, type AppTableColumn } from '@components/common';
import { roleApi, type AdminPermission, type AdminRole } from '@/api/role.api';

const RolesPage: React.FC = () => {
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [roleRes, permissionRes] = await Promise.all([
        roleApi.list({ page: 1, limit: 100 }),
        roleApi.listPermissions(),
      ]);
      setRoles(roleRes.items);
      setPermissions(permissionRes);
      setError(null);
    } catch {
      setError('Khong tai duoc vai tro / quyen.');
      setRoles([]);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const columns: AppTableColumn<AdminRole>[] = [
    { header: 'Vai tro', cell: (r) => r.name || r.code || r.id },
    { header: 'Ma', cell: (r) => r.code || '-' },
    { header: 'Mo ta', cell: (r) => r.description || '-' },
    {
      header: 'Quyen',
      cell: (r) => {
        const codes = (r.permissions || []).map((p) => p.code || p.name).filter(Boolean);
        return (
          <div data-testid='admin-role-permission-list' className='text-xs text-slate-600'>
            {codes.length ? codes.slice(0, 4).join(', ') : '-'}
          </div>
        );
      },
    },
  ];

  if (loading) return <LoadingState />;
  if (error) return <ErrorState title='Vai tro' message={error} retry={load} />;

  return (
    <div data-testid='admin-roles-page' className='space-y-4'>
      <AppPageHeader
        title='Vai tro'
        description='Quan ly vai tro va quyen truy cap.'
      />
      <AppCard noPadding>
        {roles.length === 0 ? (
          <EmptyState title='Khong co vai tro' description='Chua co du lieu vai tro trong he thong.' className='m-4' />
        ) : (
          <AppTable<AdminRole> tableTestId='admin-role-table' columns={columns} data={roles} rowKey={(r) => r.id} />
        )}
      </AppCard>
      <div className='rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700'>
        Tong so quyen: <strong>{permissions.length}</strong>
      </div>
    </div>
  );
};

export default RolesPage;
