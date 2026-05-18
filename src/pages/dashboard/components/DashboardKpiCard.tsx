import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { AppCard, LoadingState } from '@components/common';

interface DashboardKpiCardProps {
  title: string;
  value: string | number;
  description: string;
  unit?: string;
  trend?: {
    value: number;
    isUp: boolean;
    label: string;
  };
  isLoading?: boolean;
}

const DashboardKpiCard: React.FC<DashboardKpiCardProps> = ({
  title,
  value,
  description,
  unit = '',
  trend,
  isLoading = false,
}) => {
  if (isLoading) {
    return <LoadingState variant="card" />;
  }

  return (
    <AppCard className="hover:shadow-md transition-shadow">
      <h3 className="text-sm font-semibold text-muted-foreground mb-2">{title}</h3>
      <div className="flex items-baseline space-x-1 mb-2">
        <span className="text-2xl font-bold text-foreground">{value}</span>
        {unit && <span className="text-sm font-medium text-muted-foreground">{unit}</span>}
      </div>
      
      {trend && (
        <div className={`flex items-center text-xs font-medium mb-3 ${trend.isUp ? 'text-green-600' : 'text-destructive'}`}>
          {trend.isUp ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
          <span>{trend.value}%</span>
          <span className="text-muted-foreground ml-1">{trend.label}</span>
        </div>
      )}

      <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
    </AppCard>
  );
};

export default DashboardKpiCard;

