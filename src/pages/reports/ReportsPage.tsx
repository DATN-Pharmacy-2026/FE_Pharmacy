import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileDown, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { reportApi } from '@services/reporting/reporting.api';
import { ActionIconButton, AppButton, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { getStatusBadgeClassName, getStatusLabel } from '@utils/statusLabels';

interface ReportRow { id: string; reportType?: string; status?: string; branchId?: string; warehouseId?: string; createdAt?: string; }

const ReportsPage: React.FC = () => {
  const { t } = useTranslation('common');
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [reportType, setReportType] = useState('');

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
        <div className="flex justify-end gap-2">
          <ActionIconButton data-testid="row-action-process" label={t('actions.process')} icon={<Play size={16} />} onClick={() => processReport(r.id)} />
          <Link data-testid="row-action-view" aria-label={t('actions.view')} title={t('actions.view')} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-blue-50 hover:text-blue-700" to={`/reports/${r.id}`}><Eye size={16} /></Link>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('pages.reports')} message={error} retry={load} />;

  return (
    <div data-testid="reports-page" className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('pages.reports')}</h1>
        <div className="flex gap-2">
          <AppButton data-testid="report-create-button" onClick={createReport}>{t('actions.createReport')}</AppButton>
          <Link to={ROUTE_PATHS.REPORT_EXPORTS}><AppButton data-testid="report-export-download-button" variant="outline" leftIcon={<FileDown size={16} />}>{t('actions.goExports')}</AppButton></Link>
        </div>
      </div>
      <div data-testid="table-filter-bar" className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <input data-testid="table-search-input" className="rounded border border-slate-300 bg-white px-3 py-2" placeholder={t('labels.type')} value={reportType} onChange={(e) => setReportType(e.target.value)} />
        <input data-testid="report-status-filter" className="rounded border border-slate-300 bg-white px-3 py-2" placeholder={t('labels.status')} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>
      {rows.length === 0 ? <EmptyState title={t('states.empty')} /> : (
        <>
          <AppTable<ReportRow> tableTestId="report-table" columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default ReportsPage;
