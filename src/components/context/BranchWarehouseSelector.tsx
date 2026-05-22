import React from 'react';
import BranchSwitcher from './BranchSwitcher';
import WarehouseSwitcher from './WarehouseSwitcher';
import { AlertCircle } from 'lucide-react';
import { useBranchContext } from '@hooks/useBranchContext';
import { useTranslation } from 'react-i18next';

const BranchWarehouseSelector: React.FC = () => {
  const { t } = useTranslation(['common']);
  const { selectedBranchId, selectedWarehouseId, branches, warehouses } = useBranchContext();

  const hasNoAccess = branches.length === 0 && warehouses.length === 0;

  return (
    <div data-testid="branch-warehouse-selector" className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4">
      {hasNoAccess && (
        <div className="flex items-center text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-200">
          <AlertCircle size={14} className="mr-1.5" />
          No branch/warehouse assigned
        </div>
      )}
      
      {!hasNoAccess && (
        <>
          <div className="flex items-center">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-2 hidden lg:block">
              {t('common:labels.branch')}:
            </span>
            <BranchSwitcher />
          </div>
          
          <div className="flex items-center">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mr-2 hidden lg:block">
              {t('common:labels.warehouse')}:
            </span>
            <WarehouseSwitcher />
          </div>
        </>
      )}
    </div>
  );
};

export default BranchWarehouseSelector;
