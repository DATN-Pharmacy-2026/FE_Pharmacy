import React, { useEffect, useState } from 'react';
import { auditLogApi } from '@services/reporting/reporting.api';
import { AppFilterPanel, AppInput, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

const SENSITIVE_KEYS = ['password', 'token', 'secret', 'authorization', 'cookie'];
const sanitize = (value: any): any => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(sanitize);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s)) ? '***' : sanitize(v)]));
};

const AuditLogsPage: React.FC = () => {
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [serviceName, setServiceName] = useState('');
  const [moduleName, setModuleName] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await auditLogApi.list({ page, limit: 20, serviceName: serviceName || undefined, module: moduleName || undefined });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError('Không t?i du?c nh?t ký ho?t d?ng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page, serviceName, moduleName]);

  const cols: AppTableColumn<any>[] = [
    { header: 'Service', cell: (r) => r.serviceName || '-' },
    { header: 'Module', cell: (r) => r.module || '-' },
    { header: 'Action', cell: (r) => r.action || '-' },
    { header: 'Ngày t?o', cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    { id: 'actions', header: 'Thao tác', className: 'text-right', cell: (r) => <button data-testid='audit-log-detail' className='underline text-sm' onClick={() => setDetail(r)}>Xem</button> },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='Nh?t ký ho?t d?ng' message={error} retry={load} />;

  return (
    <div data-testid='admin-audit-logs-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Nh?t ký ho?t d?ng</h1>
      <div data-testid='audit-log-filter-panel'>
        <AppFilterPanel>
          <AppInput placeholder='service' value={serviceName} onChange={(e) => setServiceName(e.target.value)} />
          <AppInput placeholder='module' value={moduleName} onChange={(e) => setModuleName(e.target.value)} />
        </AppFilterPanel>
      </div>
      {rows.length === 0 ? <EmptyState title='Không có d? li?u' /> : <><AppTable<any> tableTestId='audit-log-table' columns={cols} data={rows} rowKey={(r) => r.id} /><AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} /></>}
      {detail && <div data-testid='audit-log-json-viewer' className='rounded border p-3'><pre className='text-xs overflow-auto max-h-80'>{JSON.stringify(sanitize({ beforeData: detail.beforeData, afterData: detail.afterData, metadata: detail.metadata }), null, 2)}</pre></div>}
    </div>
  );
};

export default AuditLogsPage;

