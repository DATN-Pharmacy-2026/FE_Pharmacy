import React, { useEffect, useState } from 'react';
import { dashboardApi } from '@services/reporting/reporting.api';
import { AppButton, AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';

const DashboardPage: React.FC = () => {
  const [kpis, setKpis] = useState<Array<{ key: string; label?: string; value?: number | string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await dashboardApi.overview({});
      const items = data?.kpis || data?.items || [];
      setKpis(Array.isArray(items) ? items : []);
      setError(null);
    } catch {
      setKpis([]);
      setError('Không tải được dữ liệu dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <div data-testid='admin-dashboard-page'><LoadingState /></div>;
  if (error && kpis.length === 0) return <div data-testid='admin-dashboard-page'><ErrorState title='Dashboard' message={error} retry={load} /></div>;

  return (
    <div data-testid='admin-dashboard-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Dashboard</h1>
        <AppButton onClick={load}>Làm mới</AppButton>
      </div>
      {kpis.length === 0 ? (
        <div data-testid='dashboard-empty-state'>
          <EmptyState title='Không có dữ liệu' />
        </div>
      ) : (
        <div className='grid grid-cols-1 gap-3 md:grid-cols-4'>
          {kpis.map((k) => (
            <AppCard key={k.key}>
              <div data-testid='dashboard-kpi-card'>
                <div className='text-xs uppercase'>{k.label || k.key}</div>
                <div className='text-2xl font-bold'>{String(k.value ?? 0)}</div>
              </div>
            </AppCard>
          ))}
        </div>
      )}
      <div data-testid='dashboard-report-summary' className='rounded border p-3 text-sm'>Tóm tắt báo cáo gần đây</div>
      <div data-testid='dashboard-notification-summary' className='rounded border p-3 text-sm'>Tóm tắt thông báo gần đây</div>
      <div data-testid='dashboard-audit-summary' className='rounded border p-3 text-sm'>Tóm tắt nhật ký gần đây</div>
    </div>
  );
};

export default DashboardPage;
