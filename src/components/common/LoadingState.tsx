import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { AppCard } from './AppCard';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface LoadingStateProps {
  message?: string;
  variant?: 'default' | 'card' | 'table';
  className?: string;
}

const LoadingState: React.FC<LoadingStateProps> = ({ 
  message, 
  variant = 'default',
  className 
}) => {
  const { t } = useTranslation('common');
  const text = message ?? t('states.loading');
  if (variant === 'card') {
    return (
      <AppCard className={cn("skeleton-card animate-pulse", className)}>
        <div className="space-y-4">
          <Skeleton className="skeleton-block skeleton-text h-4 w-3/4" />
          <Skeleton className="skeleton-block skeleton-text h-4 w-1/2" />
          <div className="space-y-2 pt-4">
            <Skeleton className="skeleton-block h-10 w-full" />
          </div>
        </div>
      </AppCard>
    );
  }

  if (variant === 'table') {
    return (
      <div className={cn("skeleton-card space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900", className)}>
        <Skeleton className="skeleton-block h-10 w-full" />
        <Skeleton className="skeleton-block h-10 w-full" />
        <Skeleton className="skeleton-block h-10 w-full" />
        <Skeleton className="skeleton-block h-10 w-full" />
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center p-12 text-center", className)}>
      <div className="flex items-center space-x-2 animate-pulse text-primary font-medium">
        <div className="loading-spinner" />
        <span className="ml-2">{text}</span>
      </div>
    </div>
  );
};

export default LoadingState;
