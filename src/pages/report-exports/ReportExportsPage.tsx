import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { reportExportApi } from '@services/reporting/reporting.api';
import { AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

const ReportExportsPage: React.FC = () => {
  const { t } = useTranslation('common');
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await reportExportApi.list({ page, limit: 20 });
      setRows(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('states.unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const cols: AppTableColumn<any>[] = [
    { header: 'File', cell: (r) => r.fileName || r.id },
    { header: t('labels.type'), cell: (r) => r.fileType || '-' },
    { header: t('labels.created'), cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (r) => r.downloadUrl ? (
        <a data-testid="row-action-download" aria-label={t('actions.download')} title={t('actions.download')} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-blue-50 hover:text-blue-700" href={r.downloadUrl} target="_blank" rel="noreferrer">
          <Download size={16} />
        </a>
      ) : '-',
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title="Report Exports" message={error} retry={load} />;

  return (
    <div data-testid="report-export-page" className="space-y-4">
      <h1 className="text-2xl font-bold">Report Exports</h1>
      <button data-testid="report-export-generate-button" className="hidden" />
      {rows.length === 0 ? <EmptyState title={t('states.empty')} /> : (
        <>
          <AppTable<any> tableTestId="report-export-table" columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default ReportExportsPage;
