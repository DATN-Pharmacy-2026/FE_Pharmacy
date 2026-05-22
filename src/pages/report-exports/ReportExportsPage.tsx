import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { reportExportApi } from '@services/reporting/reporting.api';
import { AppFilterPanel, AppInput, AppPagination, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';

const ReportExportsPage: React.FC = () => {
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
      const res = await reportExportApi.list({ page, limit: 20, reportType: reportType || undefined, reportJobId: reportJobId || undefined, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError('Không t?i du?c xu?t báo cáo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page, reportType, reportJobId, dateFrom, dateTo]);

  const cols: AppTableColumn<any>[] = [
    { header: 'Tên file', cell: (r) => <span data-testid='report-export-file-name'>{r.fileName || '-'}</span> },
    { header: 'Lo?i', cell: (r) => r.fileType || '-' },
    { header: 'Báo cáo', cell: (r) => r.reportType || r.reportJobId || '-' },
    { header: 'Ngày t?o', cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    {
      id: 'actions',
      header: 'Thao tác',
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
  if (error && rows.length === 0) return <ErrorState title='Xu?t báo cáo' message={error} retry={load} />;

  return (
    <div data-testid='admin-report-exports-page' className='space-y-4'>
      <h1 className='text-2xl font-bold'>Xu?t báo cáo</h1>
      <AppFilterPanel>
        <AppInput placeholder='reportJobId' value={reportJobId} onChange={(e) => setReportJobId(e.target.value)} />
        <AppInput placeholder='Lo?i báo cáo' value={reportType} onChange={(e) => setReportType(e.target.value)} />
        <AppInput type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <AppInput type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
      </AppFilterPanel>
      {rows.length === 0 ? <div data-testid='report-export-empty-state'><EmptyState title='Không có d? li?u' /></div> : (
        <>
          <AppTable<any> tableTestId='report-export-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default ReportExportsPage;

