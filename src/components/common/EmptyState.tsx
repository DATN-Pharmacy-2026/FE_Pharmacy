import React from 'react';
import { PackageOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className
}) => {
  const { t } = useTranslation('common');
  return (
    <div className={cn("empty-state-block flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-12 text-center dark:border-slate-700 dark:bg-slate-800/40", className)}>
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm dark:bg-slate-900">
        {icon || <PackageOpen className="h-10 w-10 text-muted-foreground" />}
      </div>
      <h3 className="text-lg font-semibold text-foreground">{title ?? t('states.empty')}</h3>
      <p className="mt-2 text-sm text-muted-foreground max-w-xs mx-auto">{description ?? t('states.emptyFiltered')}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};

export default EmptyState;
