import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, FileDown, Play, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { reportApi } from '@services/reporting/reporting.api';
import {
  AppButton,
  AppIconButton,
  AppPagination,
  AppTable,
  RowActions,
  type AppTableColumn,
  EmptyState,
  ErrorState,
  LoadingState,
  AppPageHeader,
  AppSelect,
  AppCard,
} from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { getStatusBadgeClassName, getStatusLabel } from '@utils/statusLabels';

interface ReportRow { id: string; reportType?: string; status?: string; branchId?: string; warehouseId?: string; createdAt?: string; }

const ReportsPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const [searchParams] = useSearchParams();
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [reportType, setReportType] = useState('');
  const [reportTypeOptions, setReportTypeOptions] = useState<string[]>([
    'SALES_SUMMARY',
    'SALES_DETAIL',
    'MARGIN_ANALYSIS',
    'PROFIT_AND_LOSS',
    'PAYMENT_RECONCILIATION',
    'INVENTORY_SUMMARY',
    'STOCK_TRANSFER',
    'GOODS_RECEIPT',
  ]);
  const statusOptions = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];

  useEffect(() => {
    const nextType = searchParams.get('type') || searchParams.get('reportType') || '';
    const nextStatus = searchParams.get('status') || '';
    setReportType(nextType);
    setStatus(nextStatus);
    setPage(1);
  }, [searchParams]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await reportApi.list({ page, limit: 20, status: status || undefined, reportType: reportType || undefined });
      setRows(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('states.unavailable'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status, reportType]);

  useEffect(() => {
    const loadTypes = async () => {
      try {
        const res = await reportApi.types();
        const next = (res?.items || []).map((i) => i.code).filter(Boolean);
        if (next.length > 0) setReportTypeOptions(next);
      } catch {
        // keep local fallback options
      }
    };
    void loadTypes();
  }, []);

  const createReport = async () => {
    try {
      await reportApi.create({ reportType: reportType || 'SALES_SUMMARY' });
      await load();
    } catch {
      setError(t('states.failure'));
    }
  };

  const processReport = async (id: string) => {
    try {
      await reportApi.process(id);
      await load();
    } catch {
      setError(t('states.failure'));
    }
  };

  const cols: AppTableColumn<ReportRow>[] = [
    { header: t('labels.id'), cell: (r) => r.id },
    { header: t('labels.type'), cell: (r) => r.reportType || '-' },
    {
      header: t('labels.status'),
      cell: (r) => r.status ? <span data-testid="report-status-badge" className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusBadgeClassName(r.status)}`}>{getStatusLabel(r.status)}</span> : '-',
    },
    { header: t('labels.created'), cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (r) => (
        <RowActions>
          <AppIconButton
            data-testid="row-action-process"
            variant="success"
            icon={<Play size={16} />}
            onClick={() => processReport(r.id)}
            aria-label={t('actions.process')}
            title={t('actions.process')}
          />
          <Link to={`/reports/${r.id}`}>
            <AppIconButton
              data-testid="row-action-view"
              variant="view"
              icon={<Eye size={16} />}
              aria-label={t('actions.view')}
              title={t('actions.view')}
            />
          </Link>
        </RowActions>
      ),
    },
  ];

  if (loading && rows.length === 0) return <LoadingState variant="table" />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:reports.title')} message={error} retry={load} />;

  return (
    <div data-testid="reports-page" className="space-y-4">
      <AppPageHeader
        title={t('admin:reports.title')}
        description={t('admin:reports.description')}
        actions={
          <div className="flex gap-2">
            <AppButton data-testid="report-create-button" onClick={createReport}>{t('actions.createReport')}</AppButton>
            <Link to={ROUTE_PATHS.REPORT_EXPORTS}>
              <AppButton data-testid="report-export-download-button" variant="outline" leftIcon={<FileDown size={16} />}>
                {t('actions.goExports')}
              </AppButton>
            </Link>
          </div>
        }
      />

      <AppCard noPadding>
        <div className="p-4">
          <div className="mb-4 flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">{t('admin:reports.filterTitle')}</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AppSelect
              label={t('labels.type')}
              placeholder={t('admin:reports.placeholders.reportType')}
              value={reportType || 'ALL'}
              onValueChange={(val) => {
                setReportType(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: t('admin:reports.options.allReportTypes') },
                ...reportTypeOptions.map((o) => ({ value: o, label: o })),
              ]}
            />
            <AppSelect
              label={t('labels.status')}
              placeholder={t('admin:reports.placeholders.status')}
              value={status || 'ALL'}
              onValueChange={(val) => {
                setStatus(val === 'ALL' ? '' : val);
                setPage(1);
              }}
              options={[
                { value: 'ALL', label: t('admin:reports.options.allStatuses') },
                ...statusOptions.map((o) => ({ value: o, label: getStatusLabel(o) })),
              ]}
            />
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
            <AppButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setReportType('');
                setStatus('');
                setPage(1);
              }}
            >
              {t('common:actions.reset')}
            </AppButton>
          </div>
        </div>
      </AppCard>

      {rows.length === 0 ? (
        <EmptyState title={t('states.empty')} />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<ReportRow> tableTestId="report-table" columns={cols} data={rows} rowKey={(r) => r.id} />
          </div>
          {total > 0 && (
            <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
          )}
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
