import React, { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { auditLogApi } from '@services/reporting/reporting.api';
import {
  AppButton,
  AppCard,
  AppInput,
  AppPagination,
  AppTable,
  AppPageHeader,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState
} from '@components/common';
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

  useEffect(() => {
    void load();
  }, [page, serviceFilter, moduleFilter]);

  const cols: AppTableColumn<any>[] = [
    { header: 'Service', cell: (r) => r.serviceName || '-' },
    { header: 'Module', cell: (r) => r.module || '-' },
    { header: 'Action', cell: (r) => r.action || '-' },
    { header: 'Entity', cell: (r) => `${r.entityType || '-'}:${r.entityId || '-'}` },
    { header: 'Created', cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    { header: 'Detail', className: 'text-right', cell: (r) => <AppButton data-testid='audit-log-detail-button' variant="link" size="sm" onClick={() => setDetail(r)}>Xem</AppButton> },
  ];

  if (loading && rows.length === 0) return <LoadingState variant="table" />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:auditLogs.title')} message={error} retry={load} />;

  return (
    <div data-testid='audit-log-page' className='space-y-4'>
      <AppPageHeader
        title={t('admin:auditLogs.title')}
        description="Nhật ký hoạt động và kiểm toán hành động người dùng."
      />

      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Bộ lọc</span>
          </div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <AppInput
              data-testid='table-search-input'
              label="Tên Service"
              placeholder='Nhập tên service...'
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value);
                setPage(1);
              }}
            />
            <AppInput
              data-testid='audit-log-filter-module'
              label="Module"
              placeholder='Nhập tên module...'
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
            <AppButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setServiceFilter('');
                setModuleFilter('');
                setPage(1);
              }}
            >
              Đặt lại
            </AppButton>
          </div>
        </div>
      </AppCard>

      {rows.length === 0 ? <EmptyState title={t('admin:auditLogs.empty')} /> : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<any> tableTestId='audit-log-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          </div>
          {total > 0 && (
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      )}

      {detail && (
        <div data-testid='audit-log-detail-drawer' className='border border-border rounded-xl p-4 bg-card text-foreground shadow-lg mt-4'>
          <div className='flex justify-between items-center mb-3'>
            <strong className="text-base font-semibold">Detail</strong>
            <AppButton variant='ghost' size='sm' onClick={() => setDetail(null)}>Dong</AppButton>
          </div>
          <pre className='text-xs overflow-auto max-h-80 bg-muted/40 p-3 rounded-lg border border-border text-muted-foreground'>{JSON.stringify(maskSensitive({ beforeData: detail.beforeData, afterData: detail.afterData, metadata: detail.metadata }), null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default AuditLogsPage;

