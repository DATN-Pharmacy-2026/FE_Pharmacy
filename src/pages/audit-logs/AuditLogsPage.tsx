import React, { useEffect, useState } from 'react';
import { auditLogApi } from '@services/reporting/reporting.api';
import { AppCard, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useTranslation } from 'react-i18next';

const SENSITIVE_KEYS = ['password','passwordHash','accessToken','refreshToken','token','secret','authorization','cookie','smtpPass','databaseUrl'];

const maskSensitive = (value: any): any => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(maskSensitive);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s.toLowerCase())) ? '***' : maskSensitive(v)]));
};

const AuditLogsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [serviceFilter, setServiceFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await auditLogApi.list({ page, limit: 20, serviceName: serviceFilter || undefined, module: moduleFilter || undefined });
      setRows(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('common:states.unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, serviceFilter, moduleFilter]);

  const cols: AppTableColumn<any>[] = [
    { header: 'Service', cell: (r) => r.serviceName || '-' },
    { header: 'Module', cell: (r) => r.module || '-' },
    { header: 'Action', cell: (r) => r.action || '-' },
    { header: 'Entity', cell: (r) => `${r.entityType || '-'}:${r.entityId || '-'}` },
    { header: 'Created', cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    { header: 'Detail', className: 'text-right', cell: (r) => <button data-testid='audit-log-detail-button' className='underline text-sm' onClick={() => setDetail(r)}>Xem</button> },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:auditLogs.title')} message={error} retry={load} />;

  return (
    <div data-testid='audit-log-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>{t('admin:auditLogs.title')}</h1>
      <div data-testid='table-filter-bar' className='grid grid-cols-1 md:grid-cols-2 gap-2'>
        <input data-testid='table-search-input' className='border rounded px-3 py-2' placeholder='serviceName' value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} />
        <input data-testid='audit-log-filter-module' className='border rounded px-3 py-2' placeholder='module' value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} />
      </div>
      {rows.length === 0 ? <EmptyState title={t('admin:auditLogs.empty')} /> : (
        <>
          <AppTable<any> tableTestId='audit-log-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppCard noPadding><AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /></AppCard>
        </>
      )}

      {detail && (
        <div data-testid='audit-log-detail-drawer' className='border rounded p-3 bg-white'>
          <div className='flex justify-between items-center mb-2'><strong>Detail</strong><button className='underline text-sm' onClick={() => setDetail(null)}>Dong</button></div>
          <pre className='text-xs overflow-auto max-h-80'>{JSON.stringify(maskSensitive({ beforeData: detail.beforeData, afterData: detail.afterData, metadata: detail.metadata }), null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default AuditLogsPage;

