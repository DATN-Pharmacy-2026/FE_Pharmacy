import React from 'react';
import { useBranchContext } from '@hooks/useBranchContext';
import { AlertCircle, CheckCircle2, Building2, Warehouse } from 'lucide-react';
import { AppCard, AppBadge } from '@components/common';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useTranslation } from 'react-i18next';

const DashboardContextSummary: React.FC = () => {
  const { selectedBranchId, selectedWarehouseId, selectedBranchName, selectedWarehouseName } = useBranchContext();
  const { t } = useTranslation(['dashboard', 'common']);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
      {!selectedBranchId ? (
        <Alert variant="warning">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="font-bold">{t('dashboard:context.noBranch')}</AlertTitle>
          <AlertDescription>
            {t('dashboard:context.noBranchDescription')}
          </AlertDescription>
        </Alert>
      ) : (
        <AppCard className="flex items-center p-4">
          <div className="bg-primary/10 p-3 rounded-lg mr-4 text-primary">
            <Building2 size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('dashboard:context.currentBranch')}</p>
            <p className="font-bold text-foreground">{selectedBranchName}</p>
            <div className="flex items-center mt-1">
              <AppBadge variant="success" className="text-[10px] h-4 px-1.5 gap-1">
                <CheckCircle2 size={10} />
                Connected
              </AppBadge>
            </div>
          </div>
        </AppCard>
      )}

      {!selectedWarehouseId ? (
        <Alert variant="warning">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="font-bold">{t('dashboard:context.noWarehouse')}</AlertTitle>
          <AlertDescription>
            {t('dashboard:context.noWarehouseDescription')}
          </AlertDescription>
        </Alert>
      ) : (
        <AppCard className="flex items-center p-4">
          <div className="bg-primary/10 p-3 rounded-lg mr-4 text-primary">
            <Warehouse size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('dashboard:context.currentWarehouse')}</p>
            <p className="font-bold text-foreground">{selectedWarehouseName}</p>
            <div className="flex items-center mt-1">
              <AppBadge variant="success" className="text-[10px] h-4 px-1.5 gap-1">
                <CheckCircle2 size={10} />
                Connected
              </AppBadge>
            </div>
          </div>
        </AppCard>
      )}
    </div>
  );
};

export default DashboardContextSummary;

