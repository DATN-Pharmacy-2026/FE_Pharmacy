import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { type AuditLog, auditLogApi } from '@services/reporting/reporting.api';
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
import {
  formatAuditDetailEntries,
  getAuditActionLabel,
  getAuditActorLabel,
  getAuditModuleLabel,
  getAuditObjectPresentation,
  getAuditServiceLabel,
  isEmptyAuditDetails,
} from '@utils/admin-display';
import { useTranslation } from 'react-i18next';

const SENSITIVE_KEYS = ['password', 'passwordHash', 'accessToken', 'refreshToken', 'token', 'secret', 'authorization', 'cookie', 'smtpPass', 'databaseUrl'];

const maskSensitive = (value: any): any => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(maskSensitive);
  return Object.fromEntries(
    Object.entries(value).map(([key, nestedValue]) => [
      key,
      SENSITIVE_KEYS.some((sensitiveKey) => key.toLowerCase().includes(sensitiveKey.toLowerCase())) ? '***' : maskSensitive(nestedValue),
    ]),
  );
};

const AuditLogsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [rows, setRows] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AuditLog | null>(null);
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

  const cols: AppTableColumn<AuditLog>[] = useMemo(() => [
    {
      header: t('admin:auditLogs.columns.service', { defaultValue: 'Dịch vụ' }),
      cell: (row) => getAuditServiceLabel(row.serviceName),
    },
    {
      header: t('admin:auditLogs.columns.module', { defaultValue: 'Phân hệ' }),
      cell: (row) => getAuditModuleLabel(row.module),
    },
    {
      header: t('admin:auditLogs.columns.action', { defaultValue: 'Hành động' }),
      cell: (row) => getAuditActionLabel(row.action),
    },
    {
      header: t('admin:auditLogs.columns.entity', { defaultValue: 'Đối tượng' }),
      cell: (row) => {
        const entity = getAuditObjectPresentation(row.entityType, row.entityId);
        return (
          <div className='space-y-1'>
            <div className='font-medium text-foreground'>{entity.label}</div>
            {entity.shortId ? <div className='text-xs text-muted-foreground'>ID: {entity.shortId}</div> : null}
          </div>
        );
      },
    },
    {
      header: 'Người thực hiện',
      cell: (row) => getAuditActorLabel(row),
    },
    {
      header: t('admin:auditLogs.columns.created'),
      cell: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-'),
    },
    {
      header: t('admin:auditLogs.columns.detail'),
      className: 'text-right',
      cell: (row) => (
        <AppButton data-testid='audit-log-detail-button' variant='link' size='sm' onClick={() => setDetail(row)}>
          Xem chi tiết
        </AppButton>
      ),
    },
  ], [t]);

  const detailEntries = useMemo(() => {
    if (!detail) return [];
    const payload = maskSensitive({
      beforeData: detail.beforeData,
      afterData: detail.afterData,
      metadata: detail.metadata,
    });
    return formatAuditDetailEntries(payload);
  }, [detail]);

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
            <AppTable<AuditLog> tableTestId='audit-log-table' columns={cols} data={rows} rowKey={(row) => row.id} />
          </div>
          {total > 0 ? <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} /> : null}
        </div>
      )}

      {detail ? (
        <div data-testid='audit-log-detail-drawer' className='mt-4 rounded-xl border border-border bg-card p-4 text-foreground shadow-lg'>
          <div className='mb-3 flex items-center justify-between'>
            <strong className='text-base font-semibold'>{t('admin:auditLogs.detailTitle')}</strong>
            <AppButton variant='ghost' size='sm' onClick={() => setDetail(null)}>
              {t('common:actions.close')}
            </AppButton>
          </div>

          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Dịch vụ</p>
              <p>{getAuditServiceLabel(detail.serviceName)}</p>
            </div>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Phân hệ</p>
              <p>{getAuditModuleLabel(detail.module)}</p>
            </div>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Hành động</p>
              <p>{getAuditActionLabel(detail.action)}</p>
            </div>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Người thực hiện</p>
              <p>{getAuditActorLabel(detail)}</p>
            </div>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Đối tượng</p>
              <div>
                <p>{getAuditObjectPresentation(detail.entityType, detail.entityId).label}</p>
                {getAuditObjectPresentation(detail.entityType, detail.entityId).shortId ? (
                  <p className='text-xs text-muted-foreground'>ID: {getAuditObjectPresentation(detail.entityType, detail.entityId).shortId}</p>
                ) : null}
              </div>
            </div>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Thời gian</p>
              <p>{detail.createdAt ? new Date(detail.createdAt).toLocaleString('vi-VN') : '-'}</p>
            </div>
          </div>

          <div className='mt-4 space-y-3'>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>Dữ liệu thay đổi</p>
            </div>
            {isEmptyAuditDetails(detail.beforeData) && isEmptyAuditDetails(detail.afterData) && isEmptyAuditDetails(detail.metadata) ? (
              <div className='rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground'>
                Không có dữ liệu chi tiết.
              </div>
            ) : (
              <div className='space-y-2 rounded-lg border border-border bg-muted/20 p-3'>
                {detailEntries.map((entry) => (
                  <div key={`${entry.label}:${entry.value}`} className='grid grid-cols-1 gap-1 border-b border-border/60 pb-2 last:border-b-0 last:pb-0 md:grid-cols-[220px_1fr]'>
                    <div className='text-sm font-medium text-foreground'>{entry.label}</div>
                    <div className='break-all text-sm text-muted-foreground'>{entry.value}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AuditLogsPage;
