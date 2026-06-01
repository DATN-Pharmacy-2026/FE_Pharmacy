import React, { useCallback, useEffect, useState } from 'react';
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
  LoadingState,
} from '@components/common';
import { useTranslation } from 'react-i18next';

const SENSITIVE_KEYS = ['password', 'passwordHash', 'accessToken', 'refreshToken', 'token', 'secret', 'authorization', 'cookie', 'smtpPass', 'databaseUrl'];

const maskSensitive = (value: any): any => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(maskSensitive);
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [
      k,
      SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s.toLowerCase())) ? '***' : maskSensitive(v),
    ]),
  );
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

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await auditLogApi.list({
        page,
        limit: 20,
        serviceName: serviceFilter || undefined,
        module: moduleFilter || undefined,
      });
      setRows(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('common:states.unavailable'));
    } finally {
      setLoading(false);
    }
  }, [moduleFilter, page, serviceFilter, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const cols: AppTableColumn<any>[] = [
    { header: t('admin:auditLogs.columns.service', { defaultValue: 'Service' }), cell: (r) => r.serviceName || '-' },
    { header: t('admin:auditLogs.columns.module', { defaultValue: 'Module' }), cell: (r) => r.module || '-' },
    { header: t('admin:auditLogs.columns.action', { defaultValue: 'Action' }), cell: (r) => r.action || '-' },
    { header: t('admin:auditLogs.columns.entity', { defaultValue: 'Entity' }), cell: (r) => `${r.entityType || '-'}:${r.entityId || '-'}` },
    { header: t('admin:auditLogs.columns.created'), cell: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-') },
    {
      header: t('admin:auditLogs.columns.detail'),
      className: 'text-right',
      cell: (r) => (
        <AppButton data-testid='audit-log-detail-button' variant='link' size='sm' onClick={() => setDetail(r)}>
          {t('common:actions.view')}
        </AppButton>
      ),
    },
  ];

  if (loading && rows.length === 0) return <LoadingState variant='table' />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:auditLogs.title')} message={error} retry={load} />;

  return (
    <div data-testid='audit-log-page' className='space-y-4'>
      <AppPageHeader
        title={t('admin:auditLogs.title')}
        description={t('admin:auditLogs.description')}
      />

      <AppCard noPadding>
        <div className='p-4'>
          <div className='mb-4 flex items-center gap-2'>
            <SlidersHorizontal size={16} className='text-muted-foreground' />
            <span className='text-sm font-semibold text-foreground'>{t('admin:auditLogs.filterTitle')}</span>
          </div>
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <AppInput
              data-testid='table-search-input'
              label={t('admin:auditLogs.filters.serviceName')}
              placeholder={t('admin:auditLogs.filters.servicePlaceholder')}
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value);
                setPage(1);
              }}
            />
            <AppInput
              data-testid='audit-log-filter-module'
              label={t('admin:auditLogs.filters.module')}
              placeholder={t('admin:auditLogs.filters.modulePlaceholder')}
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className='mt-4 flex justify-end gap-2 border-t border-border pt-4'>
            <AppButton
              variant='outline'
              size='sm'
              onClick={() => {
                setServiceFilter('');
                setModuleFilter('');
                setPage(1);
              }}
            >
              {t('common:actions.reset')}
            </AppButton>
          </div>
        </div>
      </AppCard>

      {rows.length === 0 ? (
        <EmptyState title={t('admin:auditLogs.empty')} />
      ) : (
        <div className='space-y-4'>
          <div className='glass-card overflow-x-auto rounded-2xl'>
            <AppTable<any> tableTestId='audit-log-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          </div>
          {total > 0 && <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />}
        </div>
      )}

      {detail && (
        <div data-testid='audit-log-detail-drawer' className='mt-4 rounded-xl border border-border bg-card p-4 text-foreground shadow-lg'>
          <div className='mb-3 flex items-center justify-between'>
            <strong className='text-base font-semibold'>{t('admin:auditLogs.detailTitle')}</strong>
            <AppButton variant='ghost' size='sm' onClick={() => setDetail(null)}>
              {t('common:actions.close')}
            </AppButton>
          </div>
          <pre className='max-h-80 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground'>
            {JSON.stringify(maskSensitive({ beforeData: detail.beforeData, afterData: detail.afterData, metadata: detail.metadata }), null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

export default AuditLogsPage;


