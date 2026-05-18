import React from 'react';
import { DashboardRecentActivityItem } from '@services/dashboard/dashboard.types';
import { AppCard, AppTable, SectionHeader, AppTableColumn } from '@components/common';

interface DashboardRecentActivityProps {
  activities?: DashboardRecentActivityItem[];
  isLoading?: boolean;
}

const DashboardRecentActivity: React.FC<DashboardRecentActivityProps> = ({ 
  activities = [], 
  isLoading 
}) => {
  const columns: AppTableColumn<DashboardRecentActivityItem>[] = [
    {
      header: 'Time',
      cell: (item) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : '-'}
        </span>
      ),
      className: 'w-[100px]'
    },
    {
      header: 'User',
      accessorKey: 'userName',
      className: 'font-medium'
    },
    {
      header: 'Action',
      accessorKey: 'action'
    },
    {
      header: 'Resource',
      accessorKey: 'resourceName'
    }
  ];

  return (
    <div className="space-y-4">
      <SectionHeader title="Recent Activity" />
      <AppCard noPadding>
        <AppTable
          columns={columns}
          data={activities}
          rowKey={(item) => item.id}
          loading={isLoading}
          emptyTitle="No recent activities"
          emptyDescription="User actions and system logs will appear here."
        />
      </AppCard>
    </div>
  );
};

export default DashboardRecentActivity;

