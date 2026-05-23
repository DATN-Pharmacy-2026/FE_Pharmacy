import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { reportExportApi } from '@services/reporting/reporting.api';
import { AppFilterPanel, AppInput, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

const ReportExportsPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportType, setReportType] = useState('');
  const [reportJobId, setReportJobId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await reportExportApi.list({
        page,
        limit: 20,
        reportType: reportType || undefined,
        reportJobId: reportJobId || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError(t('admin:reports.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, reportType, reportJobId, dateFrom, dateTo]);

  const cols: AppTableColumn<any>[] = [
    { header: t('admin:reportExports.columns.fileName', { defaultValue: 'File name' }), cell: (r) => <span data-testid='report-export-file-name'>{r.fileName || '-'}</span> },
    { header: t('common:labels.type'), cell: (r) => r.fileType || '-' },
    { header: t('common:pages.reports'), cell: (r) => r.reportType || r.reportJobId || '-' },
    { header: t('common:labels.created'), cell: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-') },
    {
      id: 'actions',
      header: t('common:labels.actions'),
      className: 'text-right',
      cell: (r) => {
        const href = r.downloadUrl || `/api/report-exports/${r.id}/download`;
        return (
          <a data-testid='report-export-download-button' className='inline-flex h-8 w-8 items-center justify-center rounded-md border' href={href} target='_blank' rel='noreferrer'>
            <Download size={16} />
          </a>
        );
      },
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) {
    return <ErrorState title={t('admin:reportExports.title', { defaultValue: 'Export reports' })} message={error} retry={load} />;
  }

  return (
    <div data-testid='admin-report-exports-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>{t('admin:reportExports.title', { defaultValue: 'Export reports' })}</h1>
      <AppFilterPanel>
        <AppInput placeholder='reportJobId' value={reportJobId} onChange={(e) => setReportJobId(e.target.value)} />
        <AppInput placeholder={t('admin:reports.placeholders.reportType')} value={reportType} onChange={(e) => setReportType(e.target.value)} />
        <AppInput type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <AppInput type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
      </AppFilterPanel>
      {rows.length === 0 ? (
        <div data-testid='report-export-empty-state'>
          <EmptyState title={t('common:states.empty')} />
        </div>
      ) : (
        <>
          <AppTable<any> tableTestId='report-export-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default ReportExportsPage;
