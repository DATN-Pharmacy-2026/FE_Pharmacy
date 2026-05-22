import React from 'react';
import { DashboardOperationStatus as DashboardOperationStatusType } from '@services/dashboard/dashboard.types';
import { AppCard, StatusBadge, SectionHeader } from '@components/common';

interface DashboardOperationStatusProps {
  status?: DashboardOperationStatusType;
}

const DashboardOperationStatus: React.FC<DashboardOperationStatusProps> = ({ status }) => {
  if (!status) return null;

  return (
    <div className="space-y-4">
      <SectionHeader title="Operation Status" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AppCard>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-muted-foreground">POS Terminal</span>
            <StatusBadge status={status.posTerminalStatus} />
          </div>
        </AppCard>
        
        <AppCard>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-muted-foreground">Sync Service</span>
            <StatusBadge status={status.syncStatus} />
          </div>
        </AppCard>
        
        <AppCard>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-muted-foreground">Inventory Check</span>
            <StatusBadge status={status.lastInventoryCheckStatus} />
          </div>
        </AppCard>
      </div>
    </div>
  );
};

export default DashboardOperationStatus;

