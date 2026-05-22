import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileDown, Play } from 'lucide-react';
import { reportApi } from '@services/reporting/reporting.api';
import { ActionIconButton, AppButton, AppFilterPanel, AppInput, AppPagination, AppSelect, AppTable, type AppTableColumn, EmptyState, ErrorState, LoadingState } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { usePermission } from '@hooks/usePermission';
import { useBranchContext } from '@hooks/useBranchContext';

interface ReportRow { id: string; reportType?: string; status?: string; branchId?: string; warehouseId?: string; createdAt?: string; completedAt?: string; }

const REPORT_STATUS_OPTIONS = [
  { label: 'T?t c? tr?ng thái', value: '__ALL__' },
  { label: 'PENDING', value: 'PENDING' },
  { label: 'PROCESSING', value: 'PROCESSING' },
  { label: 'COMPLETED', value: 'COMPLETED' },
  { label: 'FAILED', value: 'FAILED' },
];

const ReportsPage: React.FC = () => {
  const { hasAnyPermission } = usePermission();
  const { branches, warehouses, selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportType, setReportType] = useState('');
  const [status, setStatus] = useState('__ALL__');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [branchId, setBranchId] = useState(selectedBranchId || '');
  const [warehouseId, setWarehouseId] = useState(selectedWarehouseId || '');

  const canManage = hasAnyPermission(['report.export', 'report.manage']);

  const branchOptions = useMemo(() => [{ label: 'T?t c? chi nhánh', value: '__ALL__' }, ...branches.map((b) => ({ label: b.name || b.code || b.id, value: b.id }))], [branches]);
  const warehouseOptions = useMemo(() => [{ label: 'T?t c? kho', value: '__ALL__' }, ...warehouses.map((w) => ({ label: w.name || w.code || w.id, value: w.id }))], [warehouses]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await reportApi.list({
        page,
        limit: 20,
        reportType: reportType || undefined,
        status: status === '__ALL__' ? undefined : status,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        branchId: branchId === '__ALL__' ? undefined : branchId || undefined,
        warehouseId: warehouseId === '__ALL__' ? undefined : warehouseId || undefined,
      });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError('Không t?i du?c d? li?u báo cáo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, reportType, status, dateFrom, dateTo, branchId, warehouseId]);

  const createReport = async () => {
    await reportApi.create({
      reportType: reportType || 'SALES_SUMMARY',
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      branchId: branchId === '__ALL__' ? undefined : branchId || undefined,
      warehouseId: warehouseId === '__ALL__' ? undefined : warehouseId || undefined,
    });
    await load();
  };

  const processReport = async (id: string) => {
    await reportApi.process(id);
    await load();
  };

  const cols: AppTableColumn<ReportRow>[] = [
    { header: 'Lo?i báo cáo', cell: (r) => r.reportType || '-' },
    { header: 'Tr?ng thái', cell: (r) => <span data-testid='report-job-status'>{r.status || '-'}</span> },
    { header: 'Chi nhánh', cell: (r) => branches.find((b) => b.id === r.branchId)?.name || r.branchId || '-' },
    { header: 'Kho', cell: (r) => warehouses.find((w) => w.id === r.warehouseId)?.name || r.warehouseId || '-' },
    { header: 'Ngày t?o', cell: (r) => r.createdAt ? new Date(r.createdAt).toLocaleString('vi-VN') : '-' },
    {
      id: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      cell: (r) => (
        <div className='flex justify-end gap-2'>
          {canManage && <ActionIconButton data-testid='report-job-process-button' label='X? lý' icon={<Play size={16} />} onClick={() => void processReport(r.id)} />}
          <Link to={ROUTE_PATHS.ADMIN_REPORT_EXPORTS} className='inline-flex items-center justify-center rounded-md border px-2 py-1 text-xs'>Xu?t</Link>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='Báo cáo' message={error} retry={load} />;

  return (
    <div data-testid='admin-reports-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Báo cáo</h1>
        <div className='flex gap-2'>
          {canManage && <AppButton data-testid='report-job-create-button' onClick={() => void createReport()}>T?o báo cáo</AppButton>}
          <Link to={ROUTE_PATHS.ADMIN_REPORT_EXPORTS}><AppButton variant='outline' leftIcon={<FileDown size={16} />}>Xu?t báo cáo</AppButton></Link>
        </div>
      </div>

      <div data-testid='report-job-filter-panel'>
        <AppFilterPanel>
          <AppInput placeholder='Lo?i báo cáo' value={reportType} onChange={(e) => setReportType(e.target.value)} />
          <AppSelect options={REPORT_STATUS_OPTIONS} value={status} onValueChange={setStatus} />
          <AppInput type='date' value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <AppInput type='date' value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          <AppSelect options={branchOptions} value={branchId || '__ALL__'} onValueChange={setBranchId} />
          <AppSelect options={warehouseOptions} value={warehouseId || '__ALL__'} onValueChange={setWarehouseId} />
        </AppFilterPanel>
      </div>

      {rows.length === 0 ? <EmptyState title='Không có d? li?u' /> : (
        <>
          <AppTable<ReportRow> tableTestId='report-job-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default ReportsPage;

