import React from 'react';
import { cn } from '@/lib/utils';

export interface AppPageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  breadcrumbs?: React.ReactNode;
  className?: string;
}

export const AppPageHeader: React.FC<AppPageHeaderProps> = ({
  title,
  description,
  actions,
  breadcrumbs,
  className,
}) => {
  return (
    <div className={cn("mb-6 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900", className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          {breadcrumbs && <div className="text-xs text-slate-500 dark:text-slate-400">{breadcrumbs}</div>}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{title}</h1>
          {description && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
};
