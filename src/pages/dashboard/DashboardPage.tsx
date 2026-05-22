import React, { useEffect, useState } from 'react';
import { dashboardApi } from '@services/reporting/reporting.api';
import { AppButton, AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { useTranslation } from 'react-i18next';

const DashboardPage: React.FC = () => {
  const { t } = useTranslation(['admin', 'common']);
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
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
      setError(t('admin:common.errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [selectedBranchId, selectedWarehouseId]);

  if (loading) {
    return (
      <div data-testid='dashboard-page'>
        <LoadingState />
      </div>
    );
  }
  if (error && kpis.length === 0) {
    return (
      <div data-testid='dashboard-page'>
        <ErrorState title={t('admin:dashboard.title')} message={error} retry={load} />
      </div>
    );
  }

  return (
    <div data-testid='dashboard-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>{t('admin:dashboard.title')}</h1>
        <AppButton data-testid='dashboard-refresh-button' onClick={load}>{t('common:actions.refresh')}</AppButton>
      </div>
      <div className='grid grid-cols-1 md:grid-cols-3 gap-2'>
        <input data-testid='dashboard-date-filter' className='border rounded px-3 py-2' type='date' />
        <input data-testid='dashboard-branch-filter' className='border rounded px-3 py-2' value={selectedBranchId || ''} readOnly placeholder={t('admin:warehouses.branchContext')} />
        <input data-testid='dashboard-warehouse-filter' className='border rounded px-3 py-2' value={selectedWarehouseId || ''} readOnly placeholder={t('admin:warehouses.warehouseContext')} />
      </div>
      {kpis.length === 0 ? <EmptyState title={t('admin:dashboard.empty')} description={t('admin:dashboard.emptyDescription')} /> : (
        <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
          {kpis.map((k) => (
            <AppCard key={k.key}>
              <div data-testid='dashboard-kpi-card' className='space-y-1'>
                <div className='text-xs text-muted-foreground uppercase'>{k.label || k.key}</div>
                <div className='text-2xl font-bold'>{String(k.value ?? 0)}</div>
              </div>
            </AppCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
