import React, { useEffect, useState } from 'react';
import { dashboardApi } from '@services/reporting/reporting.api';
import { orderApi } from '@services/commerce/commerce.api';
import { AppButton, AppCard, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';
import { useTranslation } from 'react-i18next';

const DashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation(['admin', 'common', 'dashboard']);
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [kpis, setKpis] = useState<Array<{ key: string; label?: string; value?: number | string }>>([]);
  const [selectedKpiKey, setSelectedKpiKey] = useState<string | null>(null);
  const [overviewMeta, setOverviewMeta] = useState<{ date?: string; generatedAt?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await dashboardApi.overview({
        branchId: selectedBranchId || undefined,
        warehouseId: selectedWarehouseId || undefined,
      });
      const [pendingOrdersRes] = await Promise.all([
        orderApi.list({ page: 1, limit: 1, status: 'PENDING' }),
      ]);

      const baseItems = data?.kpis || data?.items || [];
      const pendingOrdersKpi = {
        key: 'pendingOnlineOrders',
        label: t('admin:dashboard.pendingOnlineOrders', { defaultValue: 'Pending Online Orders' }),
        value: pendingOrdersRes?.meta?.total ?? 0,
      };

      const normalizedBase = Array.isArray(baseItems)
        ? baseItems.filter((item: any) => item?.key !== pendingOrdersKpi.key)
        : [];

      const items = [...normalizedBase, pendingOrdersKpi];
      setKpis(Array.isArray(items) ? items : []);
      setSelectedKpiKey((prev) => prev ?? items[0]?.key ?? null);
      setOverviewMeta({
        date: data?.date,
        generatedAt: data?.generatedAt,
      });
      setError(null);
    } catch {
      setKpis([]);
      setSelectedKpiKey(null);
      setOverviewMeta(null);
      setError(t('admin:common.errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [selectedBranchId, selectedWarehouseId]);

  const resolveKpiLabel = (key?: string, label?: string) => {
    const fallbackMap: Record<string, string> = {
      todayRevenue: t('dashboard:kpi.todayRevenue', { defaultValue: 'Doanh thu hom nay' }),
      onlineOrders: t('dashboard:kpi.onlineOrders', { defaultValue: 'Don hang Online' }),
      posOrders: t('dashboard:kpi.posOrders', { defaultValue: 'Don hang POS' }),
      lowStockItems: t('dashboard:kpi.lowStockItems', { defaultValue: 'San pham sap het' }),
      expiringSoonBatches: t('dashboard:kpi.expiringSoonBatches', { defaultValue: 'Lo sap het han' }),
      pendingTransfers: t('dashboard:kpi.pendingTransfers', { defaultValue: 'Chuyen kho cho xu ly' }),
      inventoryValue: t('dashboard:kpi.inventoryValue', { defaultValue: 'Gia tri ton kho' }),
      activeBranches: t('dashboard:kpi.activeBranches', { defaultValue: 'Chi nhanh dang hoat dong' }),
      totalProducts: t('admin:dashboard.totalProducts', { defaultValue: 'Tong san pham' }),
      pendingPurchaseOrders: t('admin:dashboard.pendingPurchaseOrders', { defaultValue: 'Phieu de xuat mua cho duyet' }),
      pendingGoodsReceipts: t('admin:dashboard.pendingGoodsReceipts', { defaultValue: 'Phieu nhap kho cho xu ly' }),
      pendingOnlineOrders: t('admin:dashboard.pendingOnlineOrders', { defaultValue: 'Don hang online cho xu ly' }),
    };

    const normalizedKey = (key || '').trim();
    const lowerKey = normalizedKey.toLowerCase();
    const mappedByKey =
      fallbackMap[normalizedKey] ||
      fallbackMap[Object.keys(fallbackMap).find((k) => k.toLowerCase() === lowerKey) || ''];

    if (mappedByKey) return mappedByKey;
    if (label && label.trim()) return label;
    return normalizedKey || '-';
  };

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

  const selectedKpi = kpis.find((k) => k.key === selectedKpiKey) ?? null;

  return (
    <div data-testid='dashboard-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>{t('admin:dashboard.title')}</h1>
        <AppButton data-testid='dashboard-refresh-button' onClick={() => void load()}>
          {t('common:actions.refresh')}
        </AppButton>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-2'>
        <input data-testid='dashboard-date-filter' className='border rounded px-3 py-2' type='date' />
        <input data-testid='dashboard-branch-filter' className='border rounded px-3 py-2' value={selectedBranchId || ''} readOnly placeholder={t('admin:warehouses.branchContext')} />
        <input data-testid='dashboard-warehouse-filter' className='border rounded px-3 py-2' value={selectedWarehouseId || ''} readOnly placeholder={t('admin:warehouses.warehouseContext')} />
      </div>

      {kpis.length === 0 ? (
        <EmptyState title={t('admin:dashboard.empty')} description={t('admin:dashboard.emptyDescription')} />
      ) : (
        <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
          {kpis.map((k) => (
            <AppCard key={k.key}>
              <button
                type='button'
                data-testid='dashboard-kpi-card'
                className='w-full text-left space-y-1'
                onClick={() => setSelectedKpiKey(k.key)}
              >
                <div className='text-xs text-muted-foreground uppercase'>{resolveKpiLabel(k.key, k.label)}</div>
                <div className='text-2xl font-bold'>{String(k.value ?? 0)}</div>
              </button>
            </AppCard>
          ))}
        </div>
      )}

      {selectedKpi && (
        <AppCard>
          <div data-testid='dashboard-kpi-detail' className='space-y-2'>
            <div className='text-sm font-semibold'>{t('admin:dashboard.detailTitle', { defaultValue: 'KPI Details' })}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.key', { defaultValue: 'Key' })}:</span> {selectedKpi.key}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.label', { defaultValue: 'Label' })}:</span> {resolveKpiLabel(selectedKpi.key, selectedKpi.label)}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.value', { defaultValue: 'Value' })}:</span> {String(selectedKpi.value ?? 0)}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.branch', { defaultValue: 'Branch' })}:</span> {selectedBranchId || '-'}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.warehouse', { defaultValue: 'Warehouse' })}:</span> {selectedWarehouseId || '-'}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.date', { defaultValue: 'Date' })}:</span> {overviewMeta?.date || '-'}</div>
            <div className='text-sm'><span className='text-muted-foreground'>{t('admin:dashboard.detailFields.generated', { defaultValue: 'Generated' })}:</span> {overviewMeta?.generatedAt ? new Date(overviewMeta.generatedAt).toLocaleString(i18n.language === 'vi' ? 'vi-VN' : 'en-US') : '-'}</div>
          </div>
        </AppCard>
      )}
    </div>
  );
};

export default DashboardPage;
