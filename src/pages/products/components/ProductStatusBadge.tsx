import React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface ProductStatusBadgeProps {
  status: string;
  className?: string;
}

const STATUS_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
  INACTIVE: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800',
  DRAFT: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700',
  DISCONTINUED: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
};

const ProductStatusBadge: React.FC<ProductStatusBadgeProps> = ({ status, className }) => {
  const { t } = useTranslation('catalog');

  const label = t(`products.status.${status}`, {
    defaultValue: t('products.status.UNKNOWN'),
  });

  const colorClass = STATUS_CLASSES[status] ?? STATUS_CLASSES.DRAFT;

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border',
        colorClass,
        className
      )}
    >
      {label}
    </span>
  );
};

export default ProductStatusBadge;

