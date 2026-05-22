import React from 'react';
import DashboardKpiCard from './DashboardKpiCard';
import { DashboardKpi } from '@services/dashboard/dashboard.types';

interface DashboardKpiGridProps {
  data?: DashboardKpi[];
  isLoading?: boolean;
}

const DashboardKpiGrid: React.FC<DashboardKpiGridProps> = ({ data = [], isLoading }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {isLoading && data.length === 0 ? (
        // Show skeletons
        Array.from({ length: 4 }).map((_, i) => (
          <DashboardKpiCard
            key={i}
            title="Loading..."
            value="---"
            description="Please wait..."
            isLoading={true}
          />
        ))
      ) : (
        data.map((kpi) => (
          <DashboardKpiCard
            key={kpi.id}
            title={kpi.title}
            value={kpi.value}
            unit={kpi.unit}
            description={kpi.description}
            trend={kpi.trend}
            isLoading={isLoading}
          />
        ))
      )}
    </div>
  );
};

export default DashboardKpiGrid;

