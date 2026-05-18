import React from 'react';
import { AppCard } from './AppCard';
import { AppButton } from './AppButton';
import { Filter, RotateCcw } from 'lucide-react';

export interface AppFilterPanelProps {
  children: React.ReactNode;
  onReset?: () => void;
  onSubmit?: () => void;
}

export const AppFilterPanel: React.FC<AppFilterPanelProps> = ({
  children,
  onReset,
  onSubmit,
}) => {
  return (
    <AppCard className="mb-6">
      <div className="flex flex-col space-y-4">
        <div className="flex items-center text-sm font-semibold text-slate-700 dark:text-slate-200">
          <Filter size={16} className="mr-2" />
          Bộ lọc
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {children}
        </div>
        <div className="flex items-center justify-end space-x-2 border-t border-slate-200 pt-2 dark:border-slate-800">
          {onReset && (
            <AppButton variant="ghost" size="sm" onClick={onReset} leftIcon={<RotateCcw size={14} />}>
              Đặt lại
            </AppButton>
          )}
          {onSubmit && (
            <AppButton size="sm" onClick={onSubmit}>
              Áp dụng
            </AppButton>
          )}
        </div>
      </div>
    </AppCard>
  );
};
